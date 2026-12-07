// ไฟล์สูตรล้วน: รับค่า -> ตรวจ -> คืนผล ไม่อ่าน state และไม่แก้ข้อมูลบิล
// เงินเก็บเป็นจำนวนเต็มสตางค์ มิเตอร์เก็บเป็นหนึ่งในร้อยหน่วย เพื่อลดปัญหาทศนิยมของ JavaScript
// ถ้าปรับจำนวนตำแหน่งทศนิยม ต้องแก้ตัวคูณ/ตัวหาร ฟอร์ม และชุดทดสอบให้สอดคล้องกัน
export function scaledValue(value: unknown, label: string): number {
  // unknown รับได้หลายชนิดจากฟอร์ม; ?? แทนเฉพาะ null/undefined จึงยังรับเลข 0 ได้
  const text = String(value ?? '').trim()
  // รูปแบบที่รับ: 12, 12.3, 12.34; ไม่รับค่าว่าง ติดลบ หรือทศนิยมเกินสองหลัก
  if (!/^\d+(\.\d{1,2})?$/.test(text)) throw new Error(`${label}: กรอกจำนวนตั้งแต่ 0 ทศนิยมไม่เกิน 2 ตำแหน่ง`)
  const [whole = '0', fraction = ''] = text.split('.')
  // ตัวอย่าง "5.5" -> 5*100 + 50 = 550; แยกข้อความก่อนคำนวณแทนการคูณเลขทศนิยมตรง ๆ
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  // จุดแก้เพดานข้อมูลตัวอย่าง: ค่านี้เป็นหน่วยหลังคูณ 100 แล้ว ไม่ใช่จำนวนบาท
  if (!Number.isSafeInteger(result) || result > 1_000_000_000) throw new Error(`${label}: จำนวนสูงเกินขอบเขตตัวอย่าง`)
  return result
}

export function dateNumber(value: string): number {
  // รับ YYYY-MM-DD เท่านั้น แล้วใช้เที่ยงคืน UTC เป็นแกนคำนวณระยะห่างระหว่างวันที่
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('วันที่ไม่ถูกต้อง')
  const parsed = Date.parse(`${value}T00:00:00Z`)
  // แปลงกลับมาเทียบเพื่อกันวันที่ไม่มีจริง เช่น 30 ก.พ. ซึ่ง Date อาจเลื่อนไปเดือนถัดไป
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== value) throw new Error('วันที่ไม่มีในปฏิทิน')
  return parsed / 86_400_000 // มิลลิวินาทีต่อวัน; ผลต่างของค่านี้คือจำนวนวัน ไม่ใช่จำนวนชั่วโมง
}

export function thaiToday(now = new Date()): string {
  // en-CA ให้รูป YYYY-MM-DD ส่วน timeZone เป็นตัวกำหนดว่าวันนี้ตามเวลาประเทศไทยคือวันไหน
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function monthlyDueDate(period: string, day: number): string {
  // period คือรอบบิล YYYY-MM ส่วน day คือวันที่ประจำเดือนที่หอตั้ง (1–31)
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || Number(period.slice(0, 4)) < 2000) throw new Error('เลือกรอบบิลตั้งแต่ปี 2000')
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('วันครบกำหนดต้องเป็นเลข 1–31')
  const [year = 0, month = 0] = period.split('-').map(Number)
  const dueYear = month === 12 ? year + 1 : year
  const dueMonth = month === 12 ? 1 : month + 1
  const lastDay = new Date(Date.UTC(dueYear, dueMonth, 0)).getUTCDate()
  return `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

export function utilityCharge(previous: unknown, current: unknown, rate: unknown, label: string) {
  // before/after เป็นหนึ่งในร้อยหน่วย ส่วน rateCents เป็นสตางค์ต่อหน่วย
  const before = scaledValue(previous, `มิเตอร์${label}ก่อน`)
  const after = scaledValue(current, `มิเตอร์${label}หลัง`)
  const rateCents = scaledValue(rate, `ราคา${label}ต่อหน่วย`)
  if (after < before) throw new Error(`มิเตอร์${label}หลังต้องไม่น้อยกว่ามิเตอร์ก่อน`)
  const product = (after - before) * rateCents
  if (!Number.isSafeInteger(product)) throw new Error(`ยอด${label}สูงเกินขอบเขตตัวอย่าง`)
  // หาร 100 เพื่อคืนหน่วยเงินเป็นสตางค์ ปัดเศษแยกแต่ละรายการน้ำ/ไฟ (ไม่ปัดจำนวนหน่วยก่อน)
  return { before, after, rateCents, amountCents: Math.round(product / 100) }
}

export function lateCharge(dueDate: string, asOf: string, dailyCents: number): number {
  // asOf คือวันที่ต้องการคิดยอด: วันครบกำหนดต่างกัน 0 วันจึงยังไม่ปรับ วันถัดไปเริ่ม 1 วัน
  // จุดแก้สูตรค่าปรับอยู่ที่นี่; อัตราต่อวันของบิลแต่ละใบเก็บไว้ใน dailyFeeCents ของบิลนั้น
  const days = Math.min(30, Math.max(0, dateNumber(asOf) - dateNumber(dueDate)))
  const result = days * dailyCents
  if (!Number.isSafeInteger(dailyCents) || dailyCents < 0 || !Number.isSafeInteger(result)) throw new Error('ค่าปรับไม่ถูกต้อง')
  return result
}

export function money(cents: number): string {
  // ใช้แสดงผลเท่านั้น: สตางค์ -> บาทพร้อม ฿ และทศนิยมสองหลัก ไม่เอาข้อความนี้กลับไปบวกยอด
  return `฿${(cents / 100).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function proratedRentCents(
  monthlyRentCents: number,
  period: string,
  startDate: string,
  endDate?: string | null,
): { amountCents: number; days: number; daysInMonth: number } {
  if (!Number.isSafeInteger(monthlyRentCents) || monthlyRentCents < 0) throw new Error('ค่าเช่าไม่ถูกต้อง')
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new Error('รอบบิลไม่ถูกต้อง')
  dateNumber(startDate)
  if (endDate) dateNumber(endDate)

  const [year = 0, month = 0] = period.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const monthStart = `${period}-01`
  const monthEnd = `${period}-${String(daysInMonth).padStart(2, '0')}`

  // ถ้าช่วงสัญญาไม่ทับซ้อนเดือนนี้เลย คิด 0 วัน
  if (startDate > monthEnd || (endDate && endDate < monthStart)) {
    return { amountCents: 0, days: 0, daysInMonth }
  }

  // เข้าเดือนนี้หลังวันที่ 1 ใช้เลขวันเข้า (เช่น 30 - 15 = 15); เข้าวันที่ 1 หรือเดือนก่อนใช้ 0 เพื่อให้นับเต็มเดือน
  const startDay = startDate.slice(0, 7) === period ? Number(startDate.slice(8, 10)) : 1
  const effectiveStart = startDay === 1 ? 0 : startDay
  const effectiveEnd = endDate && endDate.slice(0, 7) === period ? Number(endDate.slice(8, 10)) : daysInMonth
  const days = Math.max(0, effectiveEnd - effectiveStart)

  // อยู่เต็มเดือนคืนยอดเต็มทันที ไม่ปัดเศษ; ไม่เต็มเดือนหารจำนวนวันจริงของเดือนแล้วปัดเป็นสตางค์
  const amountCents = days === daysInMonth
    ? monthlyRentCents
    : Math.round((monthlyRentCents * days) / daysInMonth)

  return { amountCents, days, daysInMonth }
}
