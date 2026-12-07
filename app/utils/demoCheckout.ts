import { dateNumber, scaledValue } from '~/utils/demoBilling'

// เงื่อนไขเงินประกันเป็นกติกาคงที่ที่พิมพ์ในสัญญา: ก่อนขั้นต่ำริบ, ครบขั้นต่ำจึงหักหนี้
export function completedStayMonths(startDate: string, returnDate: string) {
  const start = dateNumber(startDate)
  const end = dateNumber(returnDate)
  if (end < start) throw new Error('วันคืนห้องต้องไม่ก่อนวันเริ่มสัญญา')
  const [startYear, startMonth, startDay] = startDate.split('-').map(Number)
  const [endYear, endMonth, endDay] = returnDate.split('-').map(Number)
  let months = (endYear! - startYear!) * 12 + (endMonth! - startMonth!)
  // วันครบรอบที่ไม่มีในเดือนสั้น ให้ถือเป็นวันสุดท้ายของเดือนนั้น เช่น 31 ม.ค. → 28 ก.พ.
  const anniversaryMonthEnd = new Date(Date.UTC(startYear!, startMonth! + months, 0)).getUTCDate()
  const anniversaryDay = Math.min(startDay!, anniversaryMonthEnd)
  if (endDay! < anniversaryDay) months -= 1
  return Math.max(0, months)
}

// หน้าคืนห้องรับเฉพาะจำนวนหน่วยที่ยังไม่ออกบิล แล้วคูณราคาต่อหน่วย
export function finalUtilityCharge(unitsInput: unknown, rate: unknown, label: string) {
  const text = String(unitsInput ?? '').trim()
  if (!/^(0|[1-9]\d*)$/.test(text)) throw new Error(`หน่วย${label}ที่ยังไม่ออกบิลต้องเป็นจำนวนเต็มไม่ติดลบ`)
  const units = Number(text)
  if (!Number.isSafeInteger(units) || units > 1_000_000) throw new Error(`หน่วย${label}สูงเกินขอบเขตตัวอย่าง`)
  const rateCents = scaledValue(rate, `ราคา${label}ต่อหน่วย`)
  const amountCents = units * rateCents
  if (!Number.isSafeInteger(amountCents)) throw new Error(`ยอด${label}สูงเกินขอบเขตตัวอย่าง`)
  return { units, rateCents, amountCents }
}

// คิดการใช้ประกันครั้งเดียว: ห้ามนำยอดที่ริบไปหักหนี้ซ้ำ
export function settleCheckoutDeposit(heldCents: number, debtCents: number, leftBeforeMinimum: boolean) {
  if (!Number.isSafeInteger(heldCents) || heldCents < 0 || !Number.isSafeInteger(debtCents) || debtCents < 0) {
    throw new Error('ยอดเงินประกันหรือหนี้ไม่ถูกต้อง')
  }
  if (leftBeforeMinimum) {
    return { forfeitedCents: heldCents, appliedCents: 0, refundDueCents: 0, debtRemainingCents: debtCents }
  }
  const appliedCents = Math.min(heldCents, debtCents)
  return {
    forfeitedCents: 0,
    appliedCents,
    refundDueCents: heldCents - appliedCents,
    debtRemainingCents: debtCents - appliedCents,
  }
}
