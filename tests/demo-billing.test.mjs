import test from 'node:test'
import assert from 'node:assert/strict'
import { dateNumber, lateCharge, monthlyDueDate, proratedRentCents, scaledValue, thaiToday, utilityCharge } from '../app/utils/demoBilling.ts'
// รันด้วย node --test tests/demo-billing.test.mjs; ใช้ Node 24 ที่อ่าน TypeScript แบบลบ type ได้
// test แยกกรณีทดสอบ; assert.equal เทียบผลจริงกับผลที่คาด; assert.throws ตรวจว่าค่าผิดถูกปฏิเสธ
// ถ้าเปลี่ยนกติกาจริง ให้ปรับตัวอย่างผลที่คาดตามข้อตกลง ไม่แก้ผลทดสอบเพียงเพื่อให้ผ่าน
test('monthly due date handles short months and leap years', () => {
  assert.equal(monthlyDueDate('2027-01', 31), '2027-02-28')
  assert.equal(monthlyDueDate('2028-01', 31), '2028-02-29')
  assert.equal(monthlyDueDate('2026-03', 31), '2026-04-30')
  assert.equal(monthlyDueDate('2026-11', 5), '2026-12-05')
  assert.equal(monthlyDueDate('2026-12', 5), '2027-01-05')
  for (const day of [0, 32, 1.5, NaN]) assert.throws(() => monthlyDueDate('2026-12', day))
  for (const month of ['2026-13', '2026-00', '2026-2', 'bad']) assert.throws(() => monthlyDueDate(month, 5))
})

test('late fees start the day after due date, independently for each bill', () => {
  // ตัวเลข 10000 ในชุดนี้เป็นสตางค์ = ค่าปรับ 100 บาท/วัน เป็นข้อมูลทดสอบ ไม่ใช่อัตราบังคับของหอ
  assert.equal(lateCharge('2026-11-10', '2026-11-09', 10000), 0)
  assert.equal(lateCharge('2026-11-10', '2026-11-10', 10000), 0)
  assert.equal(lateCharge('2026-11-10', '2026-11-11', 10000), 10000)
  assert.equal(lateCharge('2026-11-10', '2026-11-12', 10000), 20000)
  assert.equal(lateCharge('2026-11-11', '2026-11-12', 5000), 5000)
  assert.equal(lateCharge('2026-11-10', '2026-12-25', 10000), 300_000)
  assert.equal(lateCharge('2026-12-31', '2027-01-01', 10000), 10000)
})

test('Bangkok midnight determines the billing day', () => {
  // 17:00 UTC ตรงกับเที่ยงคืนไทย จึงใช้เวลาเพียงหนึ่งวินาทีสองฝั่งขอบวันเพื่อตรวจ
  assert.equal(thaiToday(new Date('2026-11-11T16:59:59Z')), '2026-11-11')
  assert.equal(thaiToday(new Date('2026-11-11T17:00:00Z')), '2026-11-12')
})

test('money is exact in satang and rejects blank, negative and non-finite input', () => {
  assert.equal(scaledValue('0.29', 'money'), 29)
  assert.equal(scaledValue('3500.10', 'money'), 350010)
  assert.equal(scaledValue(0, 'money'), 0)
  for (const value of ['', ' ', -1, NaN, Infinity, '1.001', '1e3']) assert.throws(() => scaledValue(value, 'money'))
})

test('meter arithmetic uses integer readings and rounds each charge to satang', () => {
  // (101.25 - 100.10) × 5.50 = 6.325 บาท -> ปัดเป็น 6.33 บาท หรือ 633 สตางค์
  const result = utilityCharge('100.10', '101.25', '5.50', 'water')
  assert.equal(result.amountCents, 633)
  assert.equal(utilityCharge('10', '10', '5', 'water').amountCents, 0)
  assert.throws(() => utilityCharge('11', '10', '5', 'water'))
  assert.throws(() => utilityCharge('0', '10000000', '10000000', 'water'))
})

test('invalid calendar dates cannot silently normalize', () => {
  assert.throws(() => dateNumber('2026-02-30'))
  assert.throws(() => dateNumber('2026-2-01'))
  assert.equal(dateNumber('2028-03-01') - dateNumber('2028-02-28'), 2)
})

test('prorated rent calculates day difference for partial months and full rent for full months', () => {
  assert.equal(proratedRentCents(300_000, '2026-11', '2026-11-15').amountCents, 150_000)
  assert.equal(proratedRentCents(300_000, '2026-11', '2026-11-01').amountCents, 300_000)
  assert.equal(proratedRentCents(300_000, '2026-11', '2026-10-01', '2026-11-15').amountCents, 150_000)
})
