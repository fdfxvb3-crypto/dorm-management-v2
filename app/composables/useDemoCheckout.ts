import { computed, ref } from 'vue'
import { useState } from '#app'
import { useDormDemo, type Rental } from '~/composables/useDormDemo'
import { useDemoBilling, type DemoInvoice } from '~/composables/useDemoBilling'
import { dateNumber, money, scaledValue, thaiToday, utilityCharge } from '~/utils/demoBilling'
import { completedStayMonths, finalUtilityCharge, settleCheckoutDeposit } from '~/utils/demoCheckout'

export interface DemoCheckoutRecord {
  id: number
  rentalId: number
  roomNumber: string
  tenantName: string
  startDate: string
  returnDate: string
  monthsStayed: number
  water: ReturnType<typeof finalUtilityCharge>
  electricity: ReturnType<typeof finalUtilityCharge>
  priorDebtCents: number
  securityDueCents: number
  damageCents: number
  otherCents: number
  finalChargeCents: number
  heldDepositCents: number
  forfeitedCents: number
  appliedCents: number
  refundDueCents: number
  debtCollectedCents: number
  debtRemainingCents: number
  depositEvidenceRef: string
  paymentEvidenceRef: string
  refundEvidenceRef: string
  note: string
  refundStatus: 'PENDING' | 'COMPLETED'
  refundedAt: string | null
}

interface CheckoutForm {
  rentalId: number | ''
  returnDate: string
  waterUnits: string
  electricityUnits: string
  waterRate: string
  electricityRate: string
  damage: string
  other: string
  note: string
}

function emptyForm(): CheckoutForm {
  return {
    rentalId: '', returnDate: thaiToday(), waterUnits: '0', electricityUnits: '0',
    waterRate: '', electricityRate: '', damage: '0', other: '0',
    note: '',
  }
}

export function useDemoCheckout() {
  const { rooms, bookings, rentals, activeRentals, closedRentals } = useDormDemo()
  const { invoices, settings, fee, latestForRental } = useDemoBilling()
  const records = useState<DemoCheckoutRecord[]>('demo-checkout-records', () => [])
  // ปรับ record ที่สร้างจากต้นแบบก่อนแยกขั้นคืนเงินจริงให้เข้ารูปแบบสถานะปัจจุบัน
  for (const record of records.value) {
    record.note ??= ''
    record.refundStatus ??= record.refundDueCents > 0 && !record.refundEvidenceRef ? 'PENDING' : 'COMPLETED'
    record.refundedAt ??= record.refundStatus === 'COMPLETED' && record.refundDueCents > 0 ? new Date().toISOString() : null
    record.paymentEvidenceRef ??= ''
  }
  const form = ref<CheckoutForm>(emptyForm())
  const returnDateLimit = ref(thaiToday())
  // เก็บภาพข้อมูลตอนผู้ดูแลกดตรวจยอด เพื่อบังคับให้กลับมาตรวจใหม่ถ้าแก้ข้อมูลหรือยอดต้นทางเปลี่ยน
  const checkedQuote = ref<{ formKey: string; resultKey: string } | null>(null)
  const refundForms = ref<Record<number, { amount: string; evidenceRef: string }>>({})
  const errorMessage = ref('')
  const successMessage = ref('')

  const selectedRental = computed(() => activeRentals.value.find(rental => rental.id === form.value.rentalId))
  const lastInvoice = computed(() => selectedRental.value ? latestForRental(selectedRental.value.id) : undefined)

  // หลักฐานเงินจอง/เงินประกันอ้างจากประวัติเดิม เพื่อเก็บกับรายการคืนห้องโดยไม่ถามซ้ำ
  function depositEvidenceForRental(rental: Rental) {
    const bookingProof = bookings.value.find(item => item.rentalId === rental.id)?.depositSlip?.name
    const securityProofs = rental.securityPayments.map(payment => payment.evidenceRef)
    return [...(bookingProof ? [`เงินจอง ${bookingProof}`] : []), ...securityProofs].join(', ')
  }

  // เมื่อเลือกสัญญา เติมอัตราจากบิลล่าสุดก่อน ถ้ายังไม่มีบิลจึงใช้อัตราที่หน้าบิลกำหนด
  function selectRental() {
    errorMessage.value = ''
    const rental = selectedRental.value
    const invoice = lastInvoice.value
    if (!rental) return
    form.value.waterUnits = '0'
    form.value.electricityUnits = '0'
    form.value.waterRate = invoice ? String(invoice.water.rateCents / 100) : String(settings.value.waterRate)
    form.value.electricityRate = invoice ? String(invoice.electricity.rateCents / 100) : String(settings.value.electricityRate)
  }

  // สร้างยอด preview จากบิลจริงที่ยังค้าง + หน่วยหลังบิล + ค่าเสียหาย และกฎประกันในสัญญา
  function quote() {
    const rental = selectedRental.value
    const room = rooms.value.find(item => item.id === rental?.roomId)
    if (!rental || !room || room.status !== 'OCCUPIED') throw new Error('เลือกสัญญาปัจจุบันของห้องที่มีผู้เช่า')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.value.returnDate)) throw new Error('กรุณาระบุวันที่คืนห้อง')
    dateNumber(form.value.returnDate)
    if (form.value.returnDate !== thaiToday()) throw new Error('วันที่คืนห้องต้องเป็นวันปัจจุบัน')
    const monthsStayed = completedStayMonths(rental.startDate, form.value.returnDate)
    const water = finalUtilityCharge(form.value.waterUnits, form.value.waterRate, 'น้ำ')
    const electricity = finalUtilityCharge(form.value.electricityUnits, form.value.electricityRate, 'ไฟ')
    const damageCents = scaledValue(form.value.damage, 'ค่าเสียหาย')
    const otherCents = scaledValue(form.value.other, 'ค่าใช้จ่ายอื่น')
    const priorDebtCents = invoices.value
      .filter(invoice => invoice.rentalId === rental.id && !invoice.voided && invoice.payment === null && invoice.checkoutSettlement === null)
      .reduce((sum, invoice) => sum + invoice.baseCents + fee(invoice, form.value.returnDate), 0)
    const securityDueCents = rental.securityBalanceCents
    const finalChargeCents = water.amountCents + electricity.amountCents + damageCents + otherCents
    const totalDebtCents = priorDebtCents + securityDueCents + finalChargeCents
    // เงินที่ยังค้างชำระไม่ถือเป็นเงินประกันที่หอได้รับและถืออยู่
    const heldDepositCents = Math.max(0, rental.securityDepositCents - rental.securityBalanceCents)
    const settlement = settleCheckoutDeposit(heldDepositCents, totalDebtCents, monthsStayed < rental.minimumMonths)
    return {
      rental, monthsStayed, water, electricity, priorDebtCents, securityDueCents,
      damageCents, otherCents, finalChargeCents, heldDepositCents, totalDebtCents, ...settlement,
    }
  }

  function formKey() {
    return JSON.stringify(form.value)
  }

  // เปรียบเทียบเฉพาะข้อมูลที่มีผลต่อยอด ไม่รวมข้อความหมายเหตุที่ไม่เปลี่ยนการคำนวณ
  function resultKey(data: ReturnType<typeof quote>) {
    return JSON.stringify({
      rentalId: data.rental.id, returnDate: form.value.returnDate, monthsStayed: data.monthsStayed,
      priorDebtCents: data.priorDebtCents, securityDueCents: data.securityDueCents,
      water: data.water, electricity: data.electricity, damageCents: data.damageCents,
      otherCents: data.otherCents, heldDepositCents: data.heldDepositCents,
      forfeitedCents: data.forfeitedCents, appliedCents: data.appliedCents,
      refundDueCents: data.refundDueCents, debtRemainingCents: data.debtRemainingCents,
    })
  }

  // ปุ่มตรวจยอดเป็นด่านก่อนยืนยัน: เก็บภาพข้อมูลกรอกและยอดที่คำนวณได้ไว้เปรียบเทียบ
  function checkQuote() {
    errorMessage.value = ''
    successMessage.value = ''
    returnDateLimit.value = thaiToday()
    try {
      const data = quote()
      checkedQuote.value = { formKey: formKey(), resultKey: resultKey(data) }
    } catch (error) {
      checkedQuote.value = null
      errorMessage.value = (error as Error).message
    }
  }

  const preview = computed(() => {
    const checked = checkedQuote.value
    if (!checked) return { data: null, error: 'กด “ตรวจยอดจากระบบ” ก่อนยืนยันปิดสัญญา' }
    if (checked.formKey !== formKey()) return { data: null, error: 'ข้อมูลถูกแก้ไข กรุณาตรวจยอดใหม่ก่อนยืนยัน' }
    try {
      const data = quote()
      if (checked.resultKey !== resultKey(data)) return { data: null, error: 'ยอดเปลี่ยนแล้ว กรุณาตรวจยอดใหม่ก่อนยืนยัน' }
      return { data, error: '' }
    } catch (error) { return { data: null, error: (error as Error).message } }
  })

  const pendingRefunds = computed(() => records.value.filter(record => record.refundStatus === 'PENDING' && record.refundDueCents > 0))
  for (const record of pendingRefunds.value) {
    refundForms.value[record.id] ??= { amount: (record.refundDueCents / 100).toFixed(2), evidenceRef: '' }
  }
  function checkoutForRental(rentalId: number) {
    return records.value.find(item => item.rentalId === rentalId)
  }

  // ปิดสัญญาและออกบิลยอดที่เหลือ; รับเงิน/หลักฐานบิลที่หน้า /billing แยกตามโปรเจกต์เก่า
  function completeCheckout() {
    errorMessage.value = ''
    successMessage.value = ''
    returnDateLimit.value = thaiToday()
    const checked = checkedQuote.value
    if (!checked || checked.formKey !== formKey()) {
      errorMessage.value = 'กรุณาตรวจยอดอีกครั้งก่อนยืนยันปิดสัญญา'
      return
    }
    let data: ReturnType<typeof quote>
    try { data = quote() }
    catch (error) { errorMessage.value = (error as Error).message; return }
    if (checked.resultKey !== resultKey(data)) {
      checkedQuote.value = null
      errorMessage.value = 'ยอดเปลี่ยนแล้ว กรุณาตรวจยอดใหม่ก่อนยืนยัน'
      return
    }

    const rental = data.rental
    const room = rooms.value.find(item => item.id === rental.roomId)
    if (!room || rental.status !== 'ACTIVE' || room.status !== 'OCCUPIED') {
      errorMessage.value = 'สัญญาหรือสถานะห้องเปลี่ยนแล้ว กรุณาตรวจใหม่'
      return
    }
    const checkoutId = Math.max(0, ...records.value.map(item => item.id)) + 1
    const finalBillCents = data.securityDueCents + data.finalChargeCents
    let finalInvoice: DemoInvoice | null = null
    if (finalBillCents > 0) {
      // บิลคืนห้อง (CHECKOUT_FINAL) ครบกำหนดวันคืนห้องเลยตามข้อตกลง D04/D17
      const dueDate = form.value.returnDate
            let dailyFeeCents = lastInvoice.value?.dailyFeeCents ?? 0
      const rawDailyFee = String(settings.value.dailyFee ?? '').trim()
      if (rawDailyFee !== '') {
        try {
          dailyFeeCents = scaledValue(rawDailyFee, 'ค่าปรับต่อวัน')
        } catch (error) {
          errorMessage.value = (error as Error).message
          return
        }
      }
      const water = utilityCharge('0', String(data.water.units), String(data.water.rateCents / 100), 'น้ำ')
      const electricity = utilityCharge('0', String(data.electricity.units), String(data.electricity.rateCents / 100), 'ไฟ')
      const now = new Date().toISOString()
      finalInvoice = {
        id: Math.max(0, ...invoices.value.map(item => item.id)) + 1,
        rentalId: rental.id,
        roomId: rental.roomId,
        roomNumber: rental.roomNumber,
        tenantName: rental.tenantName,
        period: form.value.returnDate.slice(0, 7),
        kind: 'CHECKOUT_FINAL',
        dueDate,
        dailyFeeCents,
        rentCents: 0,
        securityDueCents: data.securityDueCents,
        water,
        electricity,
        damageCents: data.damageCents,
        otherCents: data.otherCents,
        baseCents: finalBillCents,
        issuedAt: now,
        proof: null,
        payment: null,
        checkoutSettlement: null,
        voided: null,
      }
    }
    const invoiceAllocations: { invoice: DemoInvoice; amountCents: number; depositCents: number; remainingCents: number }[] = []
    const unpaidInvoices = invoices.value
      .filter(invoice => invoice.rentalId === rental.id && !invoice.voided && invoice.payment === null && invoice.checkoutSettlement === null)
    if (finalInvoice) unpaidInvoices.push(finalInvoice)
    unpaidInvoices.sort((a, b) => a.period.localeCompare(b.period) || a.id - b.id)
    let depositRemaining = data.appliedCents
    let debtRemainingCents = 0
    for (const invoice of unpaidInvoices) {
      const invoiceDebt = invoice.baseCents + fee(invoice, form.value.returnDate)
      const depositCents = Math.min(depositRemaining, invoiceDebt)
      depositRemaining -= depositCents
      const remainingCents = invoiceDebt - depositCents
      debtRemainingCents += remainingCents
      invoiceAllocations.push({ invoice, amountCents: invoiceDebt, depositCents, remainingCents })
    }
    if (depositRemaining !== 0 || debtRemainingCents !== data.debtRemainingCents) {
      errorMessage.value = 'จัดสรรเงินประกันกับบิลคืนห้องไม่ตรงยอด กรุณาตรวจรายการแล้วลองใหม่'
      return
    }
    const record: DemoCheckoutRecord = {
      id: checkoutId,
      rentalId: rental.id,
      roomNumber: rental.roomNumber,
      tenantName: rental.tenantName,
      startDate: rental.startDate,
      returnDate: form.value.returnDate,
      monthsStayed: data.monthsStayed,
      water: data.water,
      electricity: data.electricity,
      priorDebtCents: data.priorDebtCents,
      securityDueCents: data.securityDueCents,
      damageCents: data.damageCents,
      otherCents: data.otherCents,
      finalChargeCents: data.finalChargeCents,
      heldDepositCents: data.heldDepositCents,
      forfeitedCents: data.forfeitedCents,
      appliedCents: data.appliedCents,
      refundDueCents: data.refundDueCents,
      debtCollectedCents: 0,
      debtRemainingCents,
      depositEvidenceRef: depositEvidenceForRental(rental),
      paymentEvidenceRef: '',
      refundEvidenceRef: '',
      note: form.value.note.trim(),
      refundStatus: data.refundDueCents > 0 ? 'PENDING' : 'COMPLETED',
      refundedAt: data.refundDueCents > 0 ? null : new Date().toISOString(),
    }
    records.value.push(record)
    if (finalInvoice) invoices.value.push(finalInvoice)
    // โอนยอดหนี้แต่ละบิลหลังหักประกันไปให้หน้า /billing รับชำระ โดยหยุดค่าปรับที่วันคืนห้อง
    for (const allocation of invoiceAllocations) {
      allocation.invoice.checkoutSettlement = {
        checkoutId,
        settledCents: allocation.amountCents,
        depositAppliedCents: allocation.depositCents,
        cashCollectedCents: 0,
        remainingCents: allocation.remainingCents,
        returnDate: form.value.returnDate,
        settledAt: new Date().toISOString(),
        evidenceRef: allocation.depositCents ? 'หักเงินประกันตอนคืนห้อง' : '',
      }
    }
    rental.status = 'CLOSED'
    rental.returnDate = form.value.returnDate
    // กันห้องไว้จนยอดบิลคงเหลือรับครบจาก /billing และเงินประกันที่ต้องคืนมีหลักฐานแล้ว
    room.status = debtRemainingCents > 0 || data.refundDueCents > 0 ? 'OCCUPIED' : 'VACANT'
    if (data.refundDueCents > 0) refundForms.value[record.id] = { amount: (data.refundDueCents / 100).toFixed(2), evidenceRef: '' }
    form.value = emptyForm()
    checkedQuote.value = null
    successMessage.value = debtRemainingCents > 0
      ? `ปิดสัญญาและออกบิลยอดค้าง ${money(debtRemainingCents)} แล้ว ให้รับชำระที่หน้าออกบิล ห้องยังไม่ว่างจนกว่าจะเคลียร์ยอดและเงินประกัน`
      : data.refundDueCents > 0
        ? 'ปิดสัญญาแล้ว รอยืนยันคืนเงินจริงก่อนปล่อยห้องว่าง'
        : 'ปิดสัญญาและเคลียร์ยอดครบแล้ว ห้องเริ่มให้ผู้เช่าใหม่ได้วันถัดจากวันคืน'
  }

  // ขั้นคืนเงินจริงแยกจากการปิดสัญญา; ตรวจยอดให้ตรงแล้วค่อยปล่อยห้องว่าง
  function confirmRefund(recordId: number) {
    errorMessage.value = ''
    const record = records.value.find(item => item.id === recordId)
    const values = refundForms.value[recordId]
    if (!record || record.refundStatus !== 'PENDING' || !values) {
      errorMessage.value = 'ไม่พบรายการที่รอคืนเงิน หรือรายการนี้ปิดยอดแล้ว'
      return
    }
    let amountCents: number
    try { amountCents = scaledValue(values.amount, 'ยอดคืนเงินจริง') }
    catch (error) { errorMessage.value = (error as Error).message; return }
    if (amountCents !== record.refundDueCents) {
      errorMessage.value = `ยอดคืนต้องตรงกับยอดที่รอคืน ${money(record.refundDueCents)}`
      return
    }
    const evidenceRef = values.evidenceRef.trim()
    if (evidenceRef.length < 3) {
      errorMessage.value = 'กรุณาระบุหลักฐานการคืนเงินจริงอย่างน้อย 3 ตัวอักษร'
      return
    }
    const rental = rentals.value.find(item => item.id === record.rentalId)
    const room = rooms.value.find(item => item.id === rental?.roomId)
    if (!rental || !room || rental.status !== 'CLOSED' || room.status !== 'OCCUPIED') {
      errorMessage.value = 'สถานะสัญญาหรือห้องเปลี่ยนแล้ว กรุณาตรวจใหม่'
      return
    }
    record.refundEvidenceRef = evidenceRef
    record.refundStatus = 'COMPLETED'
    record.refundedAt = new Date().toISOString()
    if (record.debtRemainingCents === 0) room.status = 'VACANT'
    refundForms.value[recordId] = { amount: '', evidenceRef: '' }
  }

  return {
    activeRentals, closedRentals, records, form, returnDateLimit, selectedRental, checkoutForRental,
    errorMessage, successMessage, preview, pendingRefunds, refundForms, selectRental, checkQuote, completeCheckout, confirmRefund,
  }
}
