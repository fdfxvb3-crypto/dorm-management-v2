import { ref } from 'vue'
import { useState } from '#app'
import { useDormDemo } from '~/composables/useDormDemo'
import { dateNumber, lateCharge, monthlyDueDate, proratedRentCents, scaledValue, thaiToday, utilityCharge } from '~/utils/demoBilling'
import { validateDemoSlip, type DemoSlip } from '~/utils/demoSlip'

// รูปแบบบิลหนึ่งใบ: ถ้าเพิ่มฟิลด์ ต้องแก้ type, draft/issueInvoice และการแสดงผลใน billing.vue
export interface DemoInvoice {
  // id ของบิล, rentalId ของสัญญา และ roomId ของห้อง เป็นคนละตัวกัน
  id: number
  rentalId: number
  roomId: number
  // คัดลอกชื่อ/เลขห้องขณะออกบิล เพื่อรักษาประวัติแม้ข้อมูลต้นทางเปลี่ยน
  roomNumber: string
  tenantName: string
  period: string
  kind: 'MONTHLY' | 'CHECKOUT_FINAL'
  // วันครบกำหนดและราคาเป็นสำเนาของบิล ไม่อ่านค่าตั้งใหม่มาคำนวณย้อนหลัง
  dueDate: string
  dailyFeeCents: number
  rentCents: number
  rentDays?: number
  rentDaysInMonth?: number
  securityDueCents: number
  // ReturnType ดึงรูปแบบผลลัพธ์จาก utilityCharge เช่น before/after/rateCents/amountCents
  water: ReturnType<typeof utilityCharge>
  electricity: ReturnType<typeof utilityCharge>
  damageCents: number
  otherCents: number
  baseCents: number
  issuedAt: string
  // null หมายถึงยังไม่มี: มี proof อย่างเดียวคือรอตรวจ ต้องมี payment จึงถือว่ารับชำระแล้ว
  proof: { reference: string; submittedAt: string; image: DemoSlip } | null
  payment: { method: 'CASH' | 'TRANSFER'; amountCents: number; lateCents: number; paidAt: string; reference: string } | null
  // บิลที่ปิดยอดผ่านขั้นคืนห้อง ไม่ถือเป็นรายรับจากใบเสร็จปกติ
  checkoutSettlement: null | { checkoutId: number; settledCents: number; depositAppliedCents: number; cashCollectedCents: number; remainingCents: number; returnDate: string; settledAt: string; evidenceRef: string }
  // บิลค้างที่ถูกยกเลิกเพื่อออกฉบับแทนตาม D15 (เก็บประวัติไว้ไม่ลบ)
  voided: null | { reason: string; voidedAt: string }
}

export function useDemoBilling() {
  // อ่านห้อง/สัญญาร่วมกับหน้าอื่น ไม่สร้างรายการผู้เช่าหรือค่าเช่าจำลองแยกอีกชุด
  const { rooms, rentals, activeRentals } = useDormDemo()
  const invoices = useState<DemoInvoice[]>('demo-invoices', () => [])
  const checkoutRecords = useState<Array<{ id: number; rentalId: number; debtCollectedCents: number; debtRemainingCents: number; paymentEvidenceRef: string; refundStatus: 'PENDING' | 'COMPLETED' }>>('demo-checkout-records', () => [])
  for (const invoice of invoices.value) {
    invoice.checkoutSettlement ??= null
    invoice.voided ??= null
    invoice.kind ??= 'MONTHLY'
    invoice.securityDueCents ??= 0
    invoice.damageCents ??= 0
    invoice.otherCents ??= 0
    if (invoice.checkoutSettlement) {
      invoice.checkoutSettlement.remainingCents ??= 0
      invoice.checkoutSettlement.returnDate ??= invoice.checkoutSettlement.settledAt.slice(0, 10)
    }
  }
  // useState แชร์ข้อมูลตาม key ระหว่างเปลี่ยนหน้า แต่ยังไม่ใช่ฐานข้อมูล รีเฟรชแล้วเริ่มใหม่
  // ค่าที่กรอกในหน้าออกบิลใช้ร่วมระหว่างรอบบิล แต่รีเฟรชแล้วเริ่มใหม่ตามข้อมูลตัวอย่าง
  const settings = useState('demo-billing-settings', () => ({
    dueDay: '',
    waterRate: '',
    electricityRate: '',
    dailyFee: '',
  }))
  const today = useState('demo-billing-today', () => thaiToday())
  // ref เป็นฟอร์มของหน้าที่เปิดอยู่; .value ใช้ใน TypeScript แต่ใน template Vue แกะให้อัตโนมัติ
  const form = ref({ rentalId: '' as number | '', period: today.value.slice(0, 7), waterBefore: '', waterAfter: '', electricityBefore: '', electricityAfter: '' })
  const errorMessage = ref('')
  const successMessage = ref('')

  function latestForRental(rentalId: number) {
    // filter สร้าง array ใหม่ก่อน sort จึงไม่สลับลำดับ invoices ต้นฉบับ; ข้ามบิลที่ถูกยกเลิก (D15)
    return invoices.value
      .filter(invoice => invoice.rentalId === rentalId && !invoice.voided)
      .sort((a, b) => b.period.localeCompare(a.period))[0]
  }

  function fillMeters() {
    // เรียกเมื่อเปลี่ยนสัญญา; ถ้ายังไม่มีบิลให้กรอกเลขก่อนเอง รอบถัดไปใช้เลขหลังของบิลล่าสุด
    const rental = activeRentals.value.find(item => item.id === form.value.rentalId)
    const previous = rental && latestForRental(rental.id)
    // ข้อมูลเก็บคูณ 100 แต่ฟอร์มรับหน่วยจริง จึงหารกลับก่อนเติมช่องกรอก
        form.value.waterBefore = previous
      ? String(previous.water.after / 100)
      : rental && rental.initialWaterMeter !== undefined ? String(rental.initialWaterMeter / 100) : ''
    form.value.electricityBefore = previous
      ? String(previous.electricity.after / 100)
      : rental && rental.initialElectricityMeter !== undefined ? String(rental.initialElectricityMeter / 100) : ''
    form.value.waterAfter = ''
    form.value.electricityAfter = ''
    errorMessage.value = ''
    successMessage.value = ''
  }

  // ตรวจและสร้างข้อมูลบิลชั่วคราว ยังไม่ push: ใช้กฎเดียวกันทั้ง preview และตอนกดออกบิล
  // ถ้าปรับกฎออกบิลให้เริ่มตรงนี้ อย่าแก้เฉพาะ :disabled ของปุ่ม เพราะไม่ครอบคลุมการเรียกฟังก์ชัน
  function draft() {
    const rental = activeRentals.value.find(item => item.id === form.value.rentalId)
    if (!rental || !rooms.value.some(room => room.id === rental.roomId && room.status === 'OCCUPIED')) throw new Error('เลือกสัญญาปัจจุบันของห้องที่มีผู้เช่า')
    const dueDate = monthlyDueDate(form.value.period, Number(settings.value.dueDay))
    // กันเดือนก่อนเริ่มสัญญา บิลซ้ำที่ยังไม่ถูกยกเลิก และรอบมิเตอร์ที่ย้อน/ซ้ำกับบิลล่าสุดของสัญญานี้
    if (form.value.period < rental.startDate.slice(0, 7)) throw new Error('รอบบิลต้องไม่ก่อนเดือนเริ่มสัญญา')
    if (invoices.value.some(invoice => invoice.rentalId === rental.id && invoice.period === form.value.period && !invoice.voided)) throw new Error('สัญญานี้มีบิลของเดือนนี้แล้ว (หากต้องการแก้ให้ยกเลิกฉบับเดิมก่อน)')
    const previous = latestForRental(rental.id)
    if (previous && form.value.period <= previous.period) throw new Error('รอบบิลต้องถัดจากบิลล่าสุดของสัญญา เพื่อไม่คิดมิเตอร์ซ้ำ')
    const water = utilityCharge(form.value.waterBefore, form.value.waterAfter, settings.value.waterRate, 'น้ำ')
    const electricity = utilityCharge(form.value.electricityBefore, form.value.electricityAfter, settings.value.electricityRate, 'ไฟ')
    // ถ้าจะรองรับเปลี่ยนมิเตอร์ ต้องออกแบบเหตุการณ์เปลี่ยนก่อน ห้ามลบเงื่อนไขนี้เพื่อให้ผ่านเฉย ๆ
    if (previous && (water.before !== previous.water.after || electricity.before !== previous.electricity.after)) throw new Error('มิเตอร์ก่อนต้องตรงกับมิเตอร์หลังของบิลล่าสุด')
    const fullRentCents = scaledValue(rental.monthlyRent, 'ค่าเช่าตามสัญญา')
    const prorated = proratedRentCents(fullRentCents, form.value.period, rental.startDate, rental.returnDate)
    const rentCents = prorated.amountCents
    const dailyFeeCents = scaledValue(settings.value.dailyFee, 'ค่าปรับต่อวัน')
    const baseCents = rentCents + water.amountCents + electricity.amountCents
    if (!fullRentCents || !Number.isSafeInteger(baseCents)) throw new Error('ค่าเช่าหรือยอดรวมไม่ถูกต้อง')
    return {
      rentalId: rental.id, roomId: rental.roomId, roomNumber: rental.roomNumber, tenantName: rental.tenantName,
      period: form.value.period, kind: 'MONTHLY' as const, dueDate, dailyFeeCents,
      rentCents, rentDays: prorated.days, rentDaysInMonth: prorated.daysInMonth,
      securityDueCents: 0, water, electricity, damageCents: 0, otherCents: 0, baseCents,
    }
  }

  function issueInvoice() {
    errorMessage.value = ''; successMessage.value = ''
    try {
      const data = draft()
      // ...data กระจายฟิลด์สำเนาจาก draft; สร้าง id/เวลาและสถานะเริ่มต้นแล้วเพิ่มลง state เพียงครั้งเดียว
      invoices.value.push({ ...data, id: Math.max(0, ...invoices.value.map(item => item.id)) + 1, issuedAt: new Date().toISOString(), proof: null, payment: null, checkoutSettlement: null, voided: null })
      successMessage.value = `ออกบิลตัวอย่างห้อง ${data.roomNumber} รอบ ${data.period} แล้ว`
      form.value.rentalId = ''
    } catch (error) { errorMessage.value = (error as Error).message } // ตรวจไม่ผ่านจะแสดงข้อความ ไม่เพิ่มบิล
  }

  // ยกเลิกบิลค้างที่ยังไม่รับเงินและยังไม่หักประกัน เพื่อให้ออกฉบับแทนได้พร้อมเก็บประวัติ (D15)
  function voidInvoice(id: number, reason: string) {
    errorMessage.value = ''; successMessage.value = ''
    const invoice = invoices.value.find(item => item.id === id)
    if (!invoice || invoice.voided) {
      errorMessage.value = 'ไม่พบบิลหรือบิลนี้ถูกยกเลิกไปแล้ว'
      return false
    }
    if (invoice.payment || invoice.checkoutSettlement) {
      errorMessage.value = 'ไม่สามารถยกเลิกบิลที่รับชำระหรือหักประกันแล้ว'
      return false
    }
    const cleanReason = reason.trim()
    if (cleanReason.length < 3 || cleanReason.length > 300) {
      errorMessage.value = 'กรุณาระบุเหตุผลยกเลิกบิล 3–300 ตัวอักษร'
      return false
    }
    invoice.voided = { reason: cleanReason, voidedAt: new Date().toISOString() }
    successMessage.value = `ยกเลิกบิล #${invoice.id} แล้ว สามารถออกฉบับแทนได้`
    return true
  }

  function fee(invoice: DemoInvoice, asOf = today.value) {
    if (invoice.voided) return 0
    // บิลรายเดือนล็อกค่าปรับ ณ วันคืน; บิลสุดท้ายยังคิดค่าปรับตามกำหนดจ่ายของวันคืนห้อง
    if (invoice.checkoutSettlement && invoice.kind !== 'CHECKOUT_FINAL') return 0
    // บิลคืนห้องที่หักประกันจนหมดแล้วไม่มีหนี้ให้คิดค่าปรับต่อ
    if (invoice.kind === 'CHECKOUT_FINAL' && invoice.checkoutSettlement?.remainingCents === 0) return 0
    // จ่ายแล้วใช้ค่าปรับที่บันทึกตอนรับเงิน จึงไม่เพิ่มยอดบิลเก่าเมื่อเวลาผ่านไป
    if (invoice.payment) return invoice.payment.lateCents
    const rental = rentals.value.find(item => item.id === invoice.rentalId)
    // ถ้าคืนห้องแล้ว เลือกวันปิดสัญญาเมื่อเร็วกว่าวันคิดยอด; ยังไม่หักเงินประกันในฟังก์ชันนี้
    const end = invoice.kind !== 'CHECKOUT_FINAL' && rental?.status === 'CLOSED' && rental.returnDate && rental.returnDate < asOf ? rental.returnDate : asOf
    return lateCharge(invoice.dueDate, end, invoice.dailyFeeCents)
  }

  function total(invoice: DemoInvoice, asOf = today.value) {
    // ?. อ่านได้แม้ payment เป็น null; ?? ใช้ยอดคำนวณเฉพาะเมื่อยังไม่มี amountCents ที่จ่ายแล้ว
    return invoice.payment?.amountCents
      ?? (invoice.checkoutSettlement
        ? invoice.checkoutSettlement.remainingCents + (invoice.kind === 'CHECKOUT_FINAL' ? fee(invoice, asOf) : 0)
        : undefined)
      ?? invoice.baseCents + fee(invoice, asOf)
  }

  function submitProof(id: number, reference: string, image: DemoSlip) {
    // ขั้นส่งหลักฐาน: ตรวจบิล/อ้างอิงซ้ำ แล้วบันทึก proof เท่านั้น ไม่สร้าง payment
    // รูปผ่านการอ่านใน browser แล้ว ยังตรวจข้อมูลซ้ำที่จุดบันทึก; ไม่ส่งออกนอกเครื่องในต้นแบบนี้
    const invoice = invoices.value.find(item => item.id === id)
    if (!invoice || invoice.voided || invoice.payment || (invoice.checkoutSettlement && invoice.checkoutSettlement.remainingCents <= 0)) throw new Error('ไม่พบบิลที่รอชำระ')
    const value = reference.trim()
    if (value.length < 3 || value.length > 200) throw new Error('กรอกเลขอ้างอิงหลักฐานตัวอย่าง 3–200 ตัวอักษร')
    if (invoices.value.some(item => item.proof?.reference === value)) throw new Error('เลขอ้างอิงนี้ถูกใช้แล้ว')
    if (invoice.proof) throw new Error('บิลนี้มีหลักฐานรอตรวจแล้ว')
    validateDemoSlip(image)
    if (invoices.value.some(item => item.proof?.image?.dataUrl === image.dataUrl)) throw new Error('รูปสลิปนี้ถูกใช้กับบิลแล้ว')
    invoice.proof = { reference: value, submittedAt: new Date().toISOString(), image: { ...image } }
  }

  function receivePayment(id: number, amount: unknown, method: 'CASH' | 'TRANSFER') {
    // ขั้นรับเงิน: กันรับซ้ำ โอนต้องมี proof และเงินสดต้องไม่มีหลักฐานโอนค้างรอตรวจ
    const invoice = invoices.value.find(item => item.id === id)
    if (!invoice || invoice.voided || invoice.payment || (invoice.checkoutSettlement && invoice.checkoutSettlement.remainingCents <= 0)) throw new Error('ไม่พบบิลที่รอชำระ หรือรับชำระแล้ว')
    if (method !== 'CASH' && method !== 'TRANSFER') throw new Error('วิธีชำระไม่ถูกต้อง')
    if (method === 'TRANSFER' && !invoice.proof) throw new Error('ต้องมีหลักฐานโอนรอตรวจก่อนยืนยันรับชำระ')
    if (method === 'CASH' && invoice.proof) throw new Error('มีหลักฐานโอนรอตรวจ กรุณาตรวจเงินเข้าก่อนรับชำระ')
    // อ่านวันไทยใหม่ตอนยืนยัน กันหน้าเปิดค้างข้ามวันแล้วรับเงินด้วยยอดค่าปรับเก่า
    const now = new Date()
    const asOf = thaiToday(now)
    const amountCents = scaledValue(amount, 'ยอดรับชำระ')
    // จุดบังคับรับเต็มยอด: ไม่รับทั้งต่ำกว่าและสูงกว่ายอดล่าสุด ไม่ควรเปลี่ยนโดยไม่แก้กฎการเงิน
    if (amountCents !== total(invoice, asOf)) throw new Error('ต้องรับเต็มยอดล่าสุดรวมค่าปรับ กรุณาตรวจยอดใหม่')
    const lateCents = fee(invoice, asOf)
    invoice.payment = { method, amountCents, lateCents, paidAt: now.toISOString(), reference: invoice.proof?.reference ?? '' }
    const settlement = invoice.checkoutSettlement
    if (settlement) {
      // บิลคืนห้องรับชำระที่หน้าออกบิล จึงอัปเดตหนี้และหลักฐานจากจุดรับเงินจริงนี้
      settlement.cashCollectedCents += amountCents
      settlement.remainingCents = 0
      settlement.evidenceRef = [settlement.evidenceRef, invoice.proof?.reference ?? (method === 'CASH' ? 'รับเงินสดหน้าออกบิล' : '')].filter(Boolean).join(' · ')
      const checkout = checkoutRecords.value.find(record => record.id === settlement.checkoutId)
      if (checkout) {
        // ค่าปรับของบิลคืนห้องที่เลยกำหนดจะถูกรวมในยอดที่รับครั้งนี้ด้วย
        if (invoice.kind === 'CHECKOUT_FINAL') checkout.debtRemainingCents += lateCents
        checkout.debtCollectedCents += amountCents
        checkout.debtRemainingCents = Math.max(0, checkout.debtRemainingCents - amountCents)
        checkout.paymentEvidenceRef = [checkout.paymentEvidenceRef, `บิล #${invoice.id}: ${invoice.proof?.reference || 'เงินสด'}`].filter(Boolean).join(' · ')
        if (checkout.debtRemainingCents === 0 && checkout.refundStatus === 'COMPLETED') {
          const rental = rentals.value.find(item => item.id === checkout.rentalId)
          const room = rooms.value.find(item => item.id === rental?.roomId)
          if (rental?.status === 'CLOSED' && room?.status === 'OCCUPIED') room.status = 'VACANT'
        }
      }
    }
  }

  // หน้าจอ destructure จากชุดนี้; ถ้าเพิ่มฟังก์ชันต้องส่งออกตรงนี้และรับใน billing.vue ด้วย
  return { invoices, settings, today, form, activeRentals, errorMessage, successMessage, latestForRental, draft, fillMeters, issueInvoice, voidInvoice, fee, total, submitProof, receivePayment }
}
