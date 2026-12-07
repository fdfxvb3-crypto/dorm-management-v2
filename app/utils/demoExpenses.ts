import { dateNumber, scaledValue } from './demoBilling.ts'
import { validateDemoSlip, type DemoSlip } from './demoSlip.ts'

// หมวดตั้งต้นอ้างอิงระบบเดิม ถ้าเพิ่มหมวดให้แก้รายการนี้และกรณีทดสอบ ไม่ต้องเขียน option เพิ่มเอง
export const expenseCategories = ['ซ่อมแซม', 'ค่าจ้าง', 'อื่นๆ'] as const
export type ExpenseCategory = typeof expenseCategories[number]
export type ExpenseStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED'
// ผลพิจารณามีสองแบบ ส่วน SUBMITTED คือสถานะก่อนพิจารณา
export type ExpenseDecision = 'APPROVED' | 'REJECTED'
export const expenseStatusLabels: Record<ExpenseStatus, string> = { SUBMITTED: 'รออนุมัติ', APPROVED: 'อนุมัติแล้ว', REJECTED: 'ไม่อนุมัติ' }
export interface ExpenseForm {
  category: string
  description: string
  amount: string | number
  expenseDate: string
  evidenceRef: string
  evidence: DemoSlip | null
}
export interface ExpenseData {
  category: ExpenseCategory
  description: string
  amountCents: number
  expenseDate: string
  evidenceRef: string
  evidence: DemoSlip | null
}
// ประวัติเก็บยอด/รายละเอียด/ชื่อไฟล์ ณ ตอนนั้น ไม่ทำสำเนารูป base64 ซ้ำทุก revision
export type ExpenseSnapshot = Omit<ExpenseData, 'evidence'> & { evidenceName: string | null }
export interface DemoExpense extends ExpenseData {
  id: number
  code: string
  status: ExpenseStatus
  createdBy: string
  createdAt: string
  updatedAt: string
  revision: number
  // ยังไม่มี review จนกว่าจะผ่านการพิจารณา
  review?: {
    reviewedBy: string
    reviewedAt: string
    decision: ExpenseDecision
    reason: string
  }
  history: {
    revision: number
    changedAt: string
    actor: string
    decision?: ExpenseDecision
    before: ExpenseSnapshot | null
    after: ExpenseSnapshot
  }[]
}
export const demoExpenseActor = 'ผู้ดูแลตัวอย่าง'

export function prepareExpense(form: ExpenseForm, today: string): ExpenseData {
  if (!expenseCategories.includes(form.category as ExpenseCategory)) throw new Error('กรุณาเลือกหมวดรายจ่าย')
  const description = form.description.trim()
  if (!description || description.length > 500) throw new Error('กรอกรายละเอียดรายจ่าย 1–500 ตัวอักษร')
  const amountCents = scaledValue(form.amount, 'จำนวนเงินรายจ่าย')
  if (amountCents <= 0) throw new Error('จำนวนเงินรายจ่ายต้องมากกว่า 0 บาท')
  if (dateNumber(form.expenseDate) > dateNumber(today)) throw new Error('รายจ่ายที่เกิดขึ้นแล้วต้องไม่ลงวันที่ล่วงหน้า')
  const evidenceRef = form.evidenceRef.trim()
  if (evidenceRef.length > 200) throw new Error('เลขอ้างอิงหลักฐานต้องไม่เกิน 200 ตัวอักษร')
  if (form.evidence) {
    try { validateDemoSlip(form.evidence) }
    catch (error) { throw new Error((error as Error).message.replaceAll('สลิป', 'หลักฐานรายจ่าย')) }
  }
  return { category: form.category as ExpenseCategory, description, amountCents, expenseDate: form.expenseDate, evidenceRef, evidence: form.evidence ? { ...form.evidence } : null }
}

function snapshot(data: ExpenseData): ExpenseSnapshot {
  return { category: data.category, description: data.description, amountCents: data.amountCents, expenseDate: data.expenseDate, evidenceRef: data.evidenceRef, evidenceName: data.evidence?.name ?? null }
}

export function createDemoExpense(form: ExpenseForm, id: number, today: string, now: string): DemoExpense {
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('รหัสรายจ่ายไม่ถูกต้อง')
  const data = prepareExpense(form, today)
  return { ...data, id, code: `EXP-${String(id).padStart(4, '0')}`, status: 'SUBMITTED', createdBy: demoExpenseActor, createdAt: now, updatedAt: now, revision: 1,
    history: [{ revision: 1, changedAt: now, actor: demoExpenseActor, before: null, after: snapshot(data) }] }
}

export function reviseDemoExpense(expense: DemoExpense, form: ExpenseForm, expectedRevision: number, today: string, now: string): DemoExpense {
  // ตรวจ state/revision ซ้ำที่จุดบันทึก ปุ่มที่ซ่อนบนหน้าจอเป็นเพียงตัวช่วย ไม่ใช่สิทธิ์จริง
  if (expense.status !== 'SUBMITTED') throw new Error('แก้ไขได้เฉพาะรายจ่ายที่รออนุมัติ')
  if (expense.revision !== expectedRevision) throw new Error('รายการเปลี่ยนแล้ว กรุณาเปิดแก้ไขใหม่')
  const data = prepareExpense(form, today)
  const unchanged = expense.category === data.category && expense.description === data.description && expense.amountCents === data.amountCents
    && expense.expenseDate === data.expenseDate && expense.evidenceRef === data.evidenceRef
    && JSON.stringify(expense.evidence) === JSON.stringify(data.evidence)
  if (unchanged) throw new Error('ยังไม่มีข้อมูลเปลี่ยนแปลง')
  const revision = expense.revision + 1
  // คืน object ใหม่และเพิ่มประวัติ ไม่เปลี่ยนค่า object ที่ฟอร์มอ้างอยู่ก่อนกดบันทึก
  return { ...expense, ...data, revision, updatedAt: now, history: [...expense.history,
    { revision, changedAt: now, actor: demoExpenseActor, before: snapshot(expense), after: snapshot(data) }] }
}

export function reviewDemoExpense(
  expense: DemoExpense,
  decision: ExpenseDecision,
  reason: string,
  expectedRevision: number,
  now: string,
): DemoExpense {
  if (expense.status !== 'SUBMITTED') {
    throw new Error('รายการนี้ผ่านการพิจารณาแล้ว')
  }
  if (expense.revision !== expectedRevision) {
    throw new Error('รายการเปลี่ยนแล้ว กรุณาเปิดตรวจใหม่')
  }
  if (decision !== 'APPROVED' && decision !== 'REJECTED') {
    throw new Error('ผลการพิจารณาไม่ถูกต้อง')
  }

  const note = reason.trim()
  if (decision === 'REJECTED' && !note) {
    throw new Error('กรุณาระบุเหตุผลที่ไม่อนุมัติ')
  }
  if (note.length > 500) {
    throw new Error('เหตุผลต้องไม่เกิน 500 ตัวอักษร')
  }
  const time = Date.parse(now)
  if (!Number.isFinite(time)) throw new Error('เวลาพิจารณาไม่ถูกต้อง')

  // ต้นแบบใช้เจ้าของตัวอย่าง เมื่อมีบัญชีจริงต้องอ่านผู้กระทำจาก session ฝั่ง server
  const actor = 'เจ้าของตัวอย่าง'
  const reviewedAt = new Date(time).toISOString()
  const revision = expense.revision + 1

  // เจ้าของพิจารณารายการที่ตนบันทึกได้ตามกติกาที่ตกลง
  return {
    ...expense,
    status: decision,
    revision,
    updatedAt: reviewedAt,
    review: { reviewedBy: actor, reviewedAt, decision, reason: note },
    history: [
      ...expense.history,
      {
        revision,
        changedAt: reviewedAt,
        actor,
        decision,
        before: snapshot(expense),
        after: snapshot(expense),
      },
    ],
  }
}
