import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemoExpense, prepareExpense, reviseDemoExpense, reviewDemoExpense } from '../app/utils/demoExpenses.ts'

const today = '2026-11-15'
const now = '2026-11-15T03:00:00Z'
const form = () => ({ category: 'ซ่อมแซม', description: '  ซ่อมก๊อกน้ำ  ', amount: '250.10', expenseDate: today, evidenceRef: '  DOC-1 ', evidence: null })

test('create validates and stores satang, trimmed values and submitted state', () => {
  const row = createDemoExpense(form(), 1, today, now)
  assert.equal(row.amountCents, 25010); assert.equal(row.description, 'ซ่อมก๊อกน้ำ')
  assert.equal(row.evidenceRef, 'DOC-1'); assert.equal(row.status, 'SUBMITTED')
  assert.equal(row.code, 'EXP-0001'); assert.equal(row.history.length, 1)
  assert.equal(row.history[0].before, null); assert.equal(row.history[0].after.amountCents, 25010)
  assert.equal(row.createdBy, 'ผู้ดูแลตัวอย่าง')
})

test('invalid money, category, description and dates fail before creation', () => {
  for (const amount of ['', 0, -1, NaN, '1.001', '10000000.01']) assert.throws(() => prepareExpense({ ...form(), amount }, today))
  for (const category of ['', 'UNKNOWN']) assert.throws(() => prepareExpense({ ...form(), category }, today))
  for (const description of [' ', 'x'.repeat(501)]) assert.throws(() => prepareExpense({ ...form(), description }, today))
  for (const expenseDate of ['', '2026-02-30', '2026-11-16']) assert.throws(() => prepareExpense({ ...form(), expenseDate }, today))
  assert.throws(() => createDemoExpense(form(), 0, today, now))
})

test('invalid evidence or excessive reference rejected', () => {
  assert.throws(() => prepareExpense({ ...form(), evidenceRef: 'x'.repeat(201) }, today))
  assert.throws(() => prepareExpense({ ...form(), evidence: { name: 'bad.svg', mime: 'image/svg+xml', size: 1, dataUrl: 'x' } }, today))
})

test('revision preserves identity, creator, old record and before/after audit', () => {
  const before = createDemoExpense(form(), 2, today, now)
  const after = reviseDemoExpense(before, { ...form(), amount: '300', description: 'ซ่อมก๊อกและท่อ' }, 1, today, '2026-11-15T04:00:00Z')
  assert.equal(before.amountCents, 25010); assert.equal(before.history.length, 1)
  assert.equal(after.amountCents, 30000); assert.equal(after.id, before.id)
  assert.equal(after.createdAt, before.createdAt); assert.equal(after.createdBy, before.createdBy)
  assert.equal(after.status, 'SUBMITTED'); assert.equal(after.revision, 2)
  assert.equal(after.history[1].before.amountCents, 25010); assert.equal(after.history[1].after.amountCents, 30000)
})

test('stale, unchanged or already reviewed records cannot be revised', () => {
  const row = createDemoExpense(form(), 1, today, now)
  assert.throws(() => reviseDemoExpense(row, { ...form(), amount: 300 }, 0, today, now))
  assert.throws(() => reviseDemoExpense(row, form(), 1, today, now))
  for (const status of ['APPROVED', 'REJECTED']) assert.throws(() => reviseDemoExpense({ ...row, status }, { ...form(), amount: 300 }, 1, today, now))
  assert.equal(row.revision, 1); assert.equal(row.history.length, 1)
})

test('data and history do not keep the mutable form reference', () => {
  const input = form(); const row = createDemoExpense(input, 1, today, now)
  input.description = 'changed'; input.amount = '999'
  assert.equal(row.description, 'ซ่อมก๊อกน้ำ'); assert.equal(row.history[0].after.amountCents, 25010)
})

test('approval preserves money and original record while recording decision and reviewer', () => {
  const row = createDemoExpense(form(), 1, today, now)
  const before = structuredClone(row)
  const reviewedAt = '2026-11-15T04:00:00Z'
  const result = reviewDemoExpense(row, 'APPROVED', '  ตรวจหลักฐานแล้ว  ', 1, reviewedAt)
  assert.deepEqual(row, before)
  assert.equal(result.id, row.id); assert.equal(result.amountCents, row.amountCents)
  assert.equal(result.createdBy, row.createdBy); assert.equal(result.createdAt, row.createdAt)
  assert.equal(result.status, 'APPROVED'); assert.equal(result.revision, 2)
  assert.equal(result.review.reviewedBy, 'เจ้าของตัวอย่าง')
  assert.equal(result.review.reviewedAt, '2026-11-15T04:00:00.000Z')
  assert.equal(result.review.reason, 'ตรวจหลักฐานแล้ว')
  assert.equal(result.history.length, 2); assert.equal(result.history[1].decision, 'APPROVED')
  assert.equal(result.history[1].before.amountCents, row.amountCents)
  assert.equal(result.history[1].after.amountCents, row.amountCents)
  assert.throws(() => reviseDemoExpense(result, { ...form(), amount: 300 }, 2, today, now))
})

test('rejection requires reason and retains it in review metadata', () => {
  const row = createDemoExpense(form(), 1, today, now)
  assert.throws(() => reviewDemoExpense(row, 'REJECTED', ' ', 1, now), /ระบุเหตุผล/)
  const result = reviewDemoExpense(row, 'REJECTED', 'หลักฐานไม่ครบ', 1, now)
  assert.equal(result.status, 'REJECTED')
  assert.equal(result.review.reason, 'หลักฐานไม่ครบ')
  assert.equal(result.history[1].decision, 'REJECTED')
  assert.equal(row.status, 'SUBMITTED')
})

test('duplicate, stale or invalid review requests fail before changing the record', () => {
  const row = createDemoExpense(form(), 1, today, now)
  const approved = reviewDemoExpense(row, 'APPROVED', '', 1, now)
  const rejected = reviewDemoExpense(row, 'REJECTED', 'ไม่ครบ', 1, now)
  for (const reviewed of [approved, rejected]) assert.throws(() => reviewDemoExpense(reviewed, 'APPROVED', '', 2, now), /ผ่านการพิจารณา/)
  assert.throws(() => reviewDemoExpense(row, 'APPROVED', '', 0, now), /เปลี่ยนแล้ว/)
  assert.throws(() => reviewDemoExpense(row, 'SUBMITTED', '', 1, now), /ผลการพิจารณา/)
  assert.throws(() => reviewDemoExpense(row, 'APPROVED', 'x'.repeat(501), 1, now), /500/)
  assert.throws(() => reviewDemoExpense(row, 'APPROVED', '', 1, 'invalid'), /เวลา/)
  assert.equal(row.revision, 1); assert.equal(row.history.length, 1)
})

test('owner can approve their own expense under the confirmed policy', () => {
  const row = { ...createDemoExpense(form(), 1, today, now), createdBy: 'เจ้าของตัวอย่าง' }
  const result = reviewDemoExpense(row, 'APPROVED', '', 1, now)
  assert.equal(result.status, 'APPROVED')
  assert.equal(result.createdBy, result.review.reviewedBy)
})
