import test from 'node:test'
import assert from 'node:assert/strict'
import { validateDemoSlip, validateSlipFile, MAX_SLIP_BYTES } from '../app/utils/demoSlip.ts'
import { createBillingDocument } from '../app/utils/demoBillingDocument.ts'

// รูปสังเคราะห์ขนาด 1 พิกเซลสำหรับตรวจไฟล์ ไม่ใช่หลักฐานโอนเงินจริง
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII='
const slip = () => ({ name: 'sample.png', mime: 'image/png', size: Buffer.from(png, 'base64').length, dataUrl: `data:image/png;base64,${png}` })
const invoice = () => ({ id: 1, rentalId: 2, roomId: 3, roomNumber: '101', tenantName: 'Demo', period: '2026-11', dueDate: '2026-11-05', dailyFeeCents: 10000, rentCents: 250000, water: { before: 0, after: 100, rateCents: 2000, amountCents: 2000 }, electricity: { before: 0, after: 100, rateCents: 800, amountCents: 800 }, baseCents: 252800, issuedAt: '2026-11-01T00:00:00Z', proof: null, payment: null })

test('valid image metadata accepted; unsupported, empty and oversized files rejected', () => {
  assert.doesNotThrow(() => validateDemoSlip(slip()))
  for (const mime of ['image/svg+xml', 'text/html', 'application/pdf']) assert.throws(() => validateSlipFile(mime, 10))
  for (const size of [0, -1, 1.5, MAX_SLIP_BYTES + 1]) assert.throws(() => validateSlipFile('image/png', size))
})

test('data URL, declared size and image signature must agree', () => {
  assert.throws(() => validateDemoSlip({ ...slip(), dataUrl: 'https://example.com/slip.png' }))
  assert.throws(() => validateDemoSlip({ ...slip(), size: 1 }))
  assert.throws(() => validateDemoSlip({ ...slip(), mime: 'image/jpeg' }))
  assert.throws(() => validateDemoSlip({ ...slip(), name: '' }))
  const fake = Buffer.from('<html>not an image</html>')
  assert.throws(() => validateDemoSlip({ ...slip(), size: fake.length, dataUrl: `data:image/png;base64,${fake.toString('base64')}` }))
})

test('pending proof cannot produce a receipt', () => {
  const row = invoice()
  row.proof = { reference: 'TEST', submittedAt: '2026-11-12T00:00:00Z', image: slip() }
  assert.throws(() => createBillingDocument(row, 'RECEIPT', 10000, '2026-11-12'))
  assert.equal(createBillingDocument(row, 'INVOICE', 10000, '2026-11-12').totalCents, 262800)
})

test('document snapshots preserve amounts and exclude proof image', () => {
  const row = invoice()
  const doc = createBillingDocument(row, 'INVOICE', 10000, '2026-11-12')
  row.water.amountCents = 900000; row.tenantName = 'Changed'
  assert.equal(doc.invoice.water.amountCents, 2000)
  assert.equal(doc.invoice.tenantName, 'Demo')
  assert.equal(doc.totalCents, 262800)
  assert.ok(!('proof' in doc.invoice))
})

test('receipt uses frozen payment totals, not new late fees', () => {
  const row = invoice()
  row.payment = { method: 'CASH', amountCents: 262800, lateCents: 10000, paidAt: '2026-11-12T00:00:00Z', reference: '' }
  const doc = createBillingDocument(row, 'RECEIPT', 990000, '2026-12-01')
  assert.equal(doc.lateCents, 10000); assert.equal(doc.totalCents, 262800)
  row.payment.amountCents = 0
  assert.equal(doc.invoice.payment.amountCents, 262800)
  assert.throws(() => createBillingDocument(row, 'OTHER', 0, '2026-11-12'))
  assert.throws(() => createBillingDocument(invoice(), 'INVOICE', -1, '2026-11-12'))
})
