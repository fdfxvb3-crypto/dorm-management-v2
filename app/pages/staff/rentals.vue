<!-- หน้า /rentals รวม TypeScript, HTML และ CSS; ข้อมูลร่วมมาจาก useDormDemo.ts -->
<!-- เปลี่ยนชื่อช่องใน template; เปลี่ยนการเติมฟอร์ม/ตรวจบันทึกที่ fillFromBooking และ addRental ใน rentals.vue -->
<script setup lang="ts">
// ตัวแปรและฟังก์ชันใน <script setup> ใช้ใน template ด้านล่างได้โดยตรง
import { computed, ref } from 'vue'
import { useState } from '#app'
import { useDormDemo, type Rental } from '~/composables/useDormDemo'
import { money, scaledValue } from '~/utils/demoBilling'

// ถ้าจะเพิ่มช่องในฟอร์ม ต้องแก้ Rental ใน useDormDemo.ts ด้วย
interface RentalForm extends Pick<Rental, 'roomNumber' | 'tenantName' | 'startDate'> {
  securityDeposit: string
  securityReceivedConfirmed: boolean
  minimumMonths: string
  tenantPhone: string
  tenantIdCard: string
  emergencyContact: string
  initialWaterMeter: string
  initialElectricityMeter: string
}

function emptyForm(): RentalForm {
  return {
    roomNumber: '',
    tenantName: '',
    startDate: '',
    securityDeposit: '',
    securityReceivedConfirmed: false,
    minimumMonths: '',
    tenantPhone: '',
    tenantIdCard: '',
    emergencyContact: '',
    initialWaterMeter: '',
    initialElectricityMeter: '',
  }
}
// อ่านรายการร่วมกับหน้าจอง
const { rooms, rentals, activeBookings, activeRentals, closedRentals, demoRooms, availableRooms: directRooms } = useDormDemo()

// booking = เลือกจากการจอง, direct = กรอกเอง
const mode = ref<'booking' | 'direct'>('booking')
const selectedRoom = ref('')
const form = ref(emptyForm())
// เงินจองที่บันทึกในรายการจอง จะถูกนำมาหักจากเงินประกันเมื่อทำสัญญา
const reservationDepositCents = ref(0)
const errorMessage = ref('')

// รายการจองต้องมีห้องอยู่จริง สถานะว่าง และยังไม่มีสัญญา
// ถ้าผู้ดูแลเปลี่ยนห้องเป็นปรับปรุงระหว่างกรอก computed นี้จะตัดออกก่อนบันทึก
const pendingBookings = computed(() =>
  activeBookings.value.filter(booking =>
    // รายการจองเดิมที่ไม่มีเงินจองครบและหลักฐาน จะใช้เริ่มสัญญาไม่ได้
    booking.bookingDepositCents > 0
    && booking.depositSubmittedCents === booking.bookingDepositCents
    && Boolean(booking.depositSlip)
    && demoRooms.value.includes(booking.roomNumber)
    && !activeRentals.value.some(rental =>
      rental.roomNumber === booking.roomNumber,
    ),
  ),
)

// แสดงเงินที่ต้องชำระเพิ่มหรือเตือนเมื่อเงินจองเกินประกัน ก่อนบันทึกสัญญา (D09)
const depositPreview = computed(() => {
  try {
    const securityDepositCents = scaledValue(form.value.securityDeposit, 'เงินประกันรวม')
    return {
      dueCents: Math.max(0, securityDepositCents - reservationDepositCents.value),
      exceedsSecurity: reservationDepositCents.value > securityDepositCents,
    }
  } catch {
    return null
  }
})

// เรียกเมื่อเปลี่ยนวิธีสร้างสัญญาหรือบันทึกสำเร็จ
function resetForm() {
  selectedRoom.value = ''
  form.value = emptyForm()
  reservationDepositCents.value = 0
  errorMessage.value = ''
}

// เลือกรายการจองแล้วคัดลอกข้อมูลลงฟอร์ม
function fillFromBooking() {
  const booking = pendingBookings.value.find(item =>
    item.roomNumber === selectedRoom.value,
  )
  errorMessage.value = ''
  if (!booking) {
    form.value = emptyForm()
    reservationDepositCents.value = 0
    return
  }
  form.value = {
    ...emptyForm(),
    roomNumber: booking.roomNumber,
    tenantName: booking.guestName,
    startDate: booking.moveInDate,
  }
  reservationDepositCents.value = booking.bookingDepositCents
}
function addRental() {
  errorMessage.value = ''
  const { roomNumber, startDate } = form.value
  const tenantName = form.value.tenantName.trim()
  const tenantPhone = form.value.tenantPhone.trim()
  const tenantIdCard = form.value.tenantIdCard.trim()
  const emergencyContact = form.value.emergencyContact.trim()
  // ตรวจตามวิธีที่เลือก เพื่อกันห้องที่ไม่พร้อมทำสัญญา
  const allowed = mode.value === 'booking'
    ? pendingBookings.value.some(booking =>
        booking.roomNumber === selectedRoom.value
        && booking.roomNumber === roomNumber,
      )
    : directRooms.value.includes(roomNumber)

  // หาห้องจริงจากรายการร่วม เพื่อเปลี่ยนสถานะหลังสร้างสัญญา
  const room = rooms.value.find(item => item.number === roomNumber)

  // ต้องพบห้อง ผ่านเงื่อนไขการสร้างสัญญา และกรอกข้อมูลครบ
  if (!room || !allowed || !tenantName || !tenantPhone || !tenantIdCard || !emergencyContact || !startDate) {
    errorMessage.value = 'กรุณาเลือกห้องและกรอกข้อมูลให้ครบ'
    return
  }

  if (closedRentals.value.some(rental =>
    rental.roomId === room.id && rental.returnDate && startDate <= rental.returnDate,
  )) {
    errorMessage.value = 'วันเริ่มสัญญาใหม่ต้องเป็นวันถัดจากวันคืนห้องของสัญญาเดิม'
    return
  }

  // ตรวจและแปลงจำนวนเงินกับระยะขั้นต่ำก่อนสร้างข้อมูลสัญญาตัวอย่าง
  let initialWaterMeter: number
  let initialElectricityMeter: number
  let securityDepositCents: number
  let minimumMonths: number
  try {
    securityDepositCents = scaledValue(form.value.securityDeposit, 'เงินประกันรวม')
    if (securityDepositCents <= 0) throw new Error('เงินประกันรวมต้องมากกว่า 0 บาท')
    minimumMonths = Number(form.value.minimumMonths)
    if (!Number.isInteger(minimumMonths) || minimumMonths < 1) {
      throw new Error('จำนวนเดือนขั้นต่ำต้องเป็นจำนวนเต็มตั้งแต่ 1 เดือน')
    }
    initialWaterMeter = scaledValue(form.value.initialWaterMeter, 'มิเตอร์น้ำเริ่มต้น')
    initialElectricityMeter = scaledValue(form.value.initialElectricityMeter, 'มิเตอร์ไฟเริ่มต้น')
  } catch (error) {
    errorMessage.value = (error as Error).message
    return
  }

  // เงินจองที่ยืนยันรับแล้วนำมาหักได้; ส่วนที่เหลือต้องรับครบในครั้งนี้ก่อนสร้างสัญญา
  const sourceBooking = mode.value === 'booking'
    ? pendingBookings.value.find(item => item.roomId === room.id)
    : undefined
  if (mode.value === 'booking' && !sourceBooking) {
    errorMessage.value = 'รายการจองต้องรับเงินจองครบและมีหลักฐานก่อนทำสัญญา'
    return
  }
  const bookingPaidCents = sourceBooking?.bookingDepositCents ?? 0
  // กฎ D09: ห้ามเงินจองเกินยอดเงินประกันที่กำหนดไว้
  if (bookingPaidCents > securityDepositCents) {
    errorMessage.value = `เงินประกันรวมต้องไม่น้อยกว่าเงินจองที่รับแล้ว (${money(bookingPaidCents)})`
    return
  }
  const securityDueCents = securityDepositCents - bookingPaidCents
  if (securityDueCents > 0 && !form.value.securityReceivedConfirmed) {
    errorMessage.value = `ยืนยันรับเงินประกันส่วนที่เหลือ ${money(securityDueCents)} บาทให้ครบก่อนสร้างสัญญา`
    return
  }

  // เพิ่มสัญญาในข้อมูลร่วม แล้วล้างฟอร์ม
  const id = Math.max(0, ...rentals.value.map(rental => rental.id)) + 1
  rentals.value.push({
    monthlyRent: room.rent,
    reservationDepositCents: bookingPaidCents,
    securityDepositCents,
    securityBalanceCents: 0,
    depositRefundCents: 0,
    depositRefundSlip: null,
    // ยอดส่วนที่เหลือถือว่ารับครบตาม checkbox ก่อนสร้างสัญญา; ไม่เปิดรับแบ่งจ่ายภายหลัง
    securityPayments: securityDueCents > 0
      ? [{ amountCents: securityDueCents, evidenceRef: 'ผู้ดูแลยืนยันรับครบก่อนสร้างสัญญา', paidAt: new Date().toISOString() }]
      : [],
    tenantPhone,
    tenantIdCard,
    emergencyContact,
    initialWaterMeter,
    initialElectricityMeter,
    minimumMonths,
    id,
    roomId: room.id,
    status: 'ACTIVE',
    returnDate: null,
    roomNumber,
    tenantName,
    startDate
  })

  // เปลี่ยนสถานะของห้องที่เพิ่งสร้างสัญญา
  room.status = 'OCCUPIED'
  if (sourceBooking) sourceBooking.rentalId = id
  resetForm()
}

// ข้อมูลหัวหอพักสำหรับพิมพ์บนสัญญา (แก้ข้อความให้ตรงกับหอพักจริงได้)
const dormInfo = useState('demo-dorm-info', () => ({
  name: 'ระบบบริหารจัดการหอพัก',
  address: '—',
  manager: 'ผู้ดูแลหอพัก',
  phone: '—',
}))

// คำนวณวันสิ้นสุดสัญญาจากวันเริ่ม + จำนวนเดือนขั้นต่ำ
function contractEndDate(startDate: string, months: number): string {
  const [y = 2026, m = 1, d = 1] = startDate.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10)
}

// เปิดเอกสารสัญญาฉบับเต็ม (ข้อ 1–15 ตามแบบสัญญา) ในหน้าต่างพิมพ์ A4 แยก
function printRental(rental: Rental) {
  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
  const room = rooms.value.find(item => item.id === rental.roomId)
  const endDate = contractEndDate(rental.startDate, rental.minimumMonths)
  const documentWindow = window.open('', '_blank', 'width=920,height=980')
  if (!documentWindow) {
    errorMessage.value = 'เบราว์เซอร์ปิดกั้นหน้าพิมพ์ กรุณาอนุญาตหน้าต่างป๊อปอัปแล้วลองใหม่'
    return
  }
  documentWindow.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>สัญญาเช่าห้องพัก ห้อง ${escapeHtml(rental.roomNumber)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; color: #111827; font-family: 'TH Sarabun New', 'Sarabun', 'IBM Plex Sans Thai', system-ui, sans-serif; font-size: 14.5px; line-height: 1.72; }
    .print-bar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 20px; background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif; font-size: 14px; }
    .print-actions { display: flex; gap: 8px; }
    .btn { padding: 8px 16px; border-radius: 6px; font: inherit; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
    .btn-primary { background: #0f5c5c; color: #ffffff; }
    .btn-primary:hover { background: #0b4646; }
    .btn-ghost { background: transparent; color: #cbd5e1; border-color: #334155; }
    .btn-ghost:hover { background: #1e293b; color: #ffffff; }
    .sheet { width: 210mm; min-height: 297mm; margin: 20px auto; padding: 16mm 20mm; background: #ffffff; box-shadow: 0 8px 30px rgba(15, 23, 42, .16); }
    .print-frame { width: 100%; border-collapse: collapse; }
    .print-frame td { padding: 0; border: 0; }
    .page-space { display: none; }
    h1 { text-align: center; font-size: 22px; font-weight: 700; margin: 0 0 6px; }
    .meta { text-align: right; font-size: 13.5px; color: #1f2937; margin: 0 0 16px; }
    p { margin: 7px 0; text-align: justify; }
    .indent { text-indent: 2rem; }
    .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 36px 28px; margin-top: 40px; text-align: center; break-inside: avoid; page-break-inside: avoid; }
    .sign-line { margin-bottom: 4px; }
    @media print {
      body { background: #ffffff; }
      .print-bar { display: none; }
      .sheet { width: auto; min-height: auto; margin: 0; padding: 0 20mm; box-shadow: none; }
      .page-space { display: block; height: 16mm; }
    }
  </style></head>
  <body>
    <div class="print-bar">
      <span>ตัวอย่างเอกสาร A4 · สัญญาเช่าห้องพัก #${rental.id} (ห้อง ${escapeHtml(rental.roomNumber)})</span>
      <div class="print-actions">
        <button type="button" class="btn btn-primary" onclick="window.print()">พิมพ์เอกสาร / บันทึก PDF</button>
        <button type="button" class="btn btn-ghost" onclick="window.close()">ปิดหน้าต่าง</button>
      </div>
    </div>
    <main class="sheet">
      <table class="print-frame">
        <thead><tr><td><div class="page-space"></div></td></tr></thead>
        <tbody><tr><td>
          <h1>สัญญาเช่าห้องพัก</h1>
          <div class="meta">ทำที่ ${escapeHtml(dormInfo.value.name)} · วันที่ ${escapeHtml(rental.startDate)} · เลขที่สัญญา #${rental.id}</div>
          <p class="indent">สัญญาทำขึ้นระหว่าง <strong>${escapeHtml(rental.tenantName)}</strong> เลขบัตรประชาชน <strong>${escapeHtml(rental.tenantIdCard)}</strong> เบอร์โทร <strong>${escapeHtml(rental.tenantPhone)}</strong> ผู้ติดต่อฉุกเฉิน <strong>${escapeHtml(rental.emergencyContact)}</strong> ซึ่งต่อไปในสัญญานี้จะเรียกว่า “ผู้เช่า” ฝ่ายหนึ่ง กับ <strong>${escapeHtml(dormInfo.value.name)}</strong> (${escapeHtml(dormInfo.value.manager)}) โทร ${escapeHtml(dormInfo.value.phone)} ซึ่งต่อไปในสัญญานี้จะเรียกว่า “ผู้ให้เช่า” อีกฝ่ายหนึ่ง</p>
          <p class="indent">คู่สัญญาทั้งสองฝ่ายตกลงทำสัญญาเช่ากันมีข้อความดังต่อไปนี้</p>
          <p class="indent"><strong>ข้อ 1.</strong> ทรัพย์ที่ผู้ให้เช่าตกลงให้เช่า และผู้เช่าตกลงเช่าห้องพักเลขที่ <strong>${escapeHtml(rental.roomNumber)}</strong> ชั้นที่ <strong>${escapeHtml(room?.floor || '—')}</strong> ชื่อหอพัก <strong>${escapeHtml(dormInfo.value.name)}</strong> ตั้งอยู่ ณ เลขที่ ${escapeHtml(dormInfo.value.address)} ซึ่งมีรายละเอียดเกี่ยวกับสภาพอาคาร รวมถึงทรัพย์สินและอุปกรณ์เครื่องใช้ต่าง ๆ ตามรายการที่ตรวจรับร่วมกัน${room?.equipment.length ? ` (${escapeHtml(room.equipment.join(', '))})` : ''}</p>
          <p class="indent"><strong>ข้อ 2.</strong> วัตถุประสงค์ของการเช่า ผู้ให้เช่าตกลงให้เช่าทรัพย์ตามข้อ 1 เพื่อวัตถุประสงค์ในการพักอาศัยเท่านั้น (ห้ามนำสัตว์เลี้ยงทุกชนิดเข้ามาในอาคารเด็ดขาด)</p>
          <p class="indent"><strong>ข้อ 3.</strong> อัตราค่าเช่าและระยะเวลาการเช่า คู่สัญญาตกลงเช่าทรัพย์ตามข้อ 1 มีกำหนดเวลา <strong>${rental.minimumMonths} เดือน</strong> นับตั้งแต่วันที่ <strong>${escapeHtml(rental.startDate)}</strong> ถึงวันที่ <strong>${endDate}</strong> โดยชำระค่าเช่าล่วงหน้าเป็นรายเดือน เดือนละ <strong>${money(rental.monthlyRent * 100)}</strong> โดยค่าเช่าเดือนแรกผู้เช่าได้ชำระให้แก่ผู้ให้เช่าในวันทำสัญญานี้แล้ว สำหรับค่าเช่าในเดือนต่อ ๆ ไป ผู้เช่าตกลงชำระให้แก่ผู้ให้เช่าตามกำหนดรอบบิลของหอพัก</p>
          <p class="indent"><strong>ข้อ 4.</strong> เงินประกันการเช่า ในวันทำสัญญานี้ ผู้เช่าได้วางเงินประกันจำนวน <strong>${money(rental.securityDepositCents)}</strong> (หักจากเงินจองที่รับแล้ว ${money(rental.reservationDepositCents)}) ให้แก่ผู้ให้เช่า เงินประกันดังกล่าวเมื่อสัญญาสิ้นสุดลงไปแล้วกรณีใด ๆ หากผู้เช่าไม่ได้ติดค้างชำระค่าเช่า หรือก่อความเสียหายใด ๆ แก่ผู้ให้เช่า ผู้ให้เช่าจะคืนเงินจำนวนดังกล่าวให้แก่ผู้เช่าทันที (ภายใน 7 วัน) เว้นแต่ผู้เช่าประสงค์จะตรวจสอบสภาพความเสียหายที่ผู้เช่าต้องรับผิดชอบ แต่หากผู้เช่ายังค้างชำระค่าเช่าหรือก่อความเสียหายใด ๆ ให้แก่ผู้ให้เช่า ผู้เช่ายินยอมให้ผู้ให้เช่านำค่าเช่าที่ค้างชำระหรือค่าเสียหายมาหักจากเงินประกันดังกล่าวได้ และคืนเงินประกันภายใน 7 วันนับแต่วันที่สัญญาเช่าสิ้นสุดลงและผู้เช่าได้เข้าครอบครองอาคาร โดยผู้ให้เช่าจะรับภาระค่าใช้จ่ายในการนำเงินคืนตามวิธีการที่ผู้เช่าแจ้งให้ทราบ และหากเงินดังกล่าวไม่พอ ผู้เช่ายังจะต้องรับผิดชอบใช้แก่ผู้ให้เช่าจนครบ หากผู้เช่าออกก่อนครบระยะขั้นต่ำ <strong>${rental.minimumMonths} เดือน</strong> จะไม่ได้รับคืนเงินประกัน</p>
          <p class="indent"><strong>ข้อ 5.</strong> ระเบียบหอพัก ผู้เช่าจะต้องปฏิบัติตามระเบียบหอพักที่ผู้ให้เช่าได้กำหนดไว้ หรือจะได้กำหนดไว้เป็นคราว ๆ เพื่อความเรียบร้อยและความปลอดภัยของผู้เช่าทุกคน และให้ถือว่าระเบียบดังกล่าวเป็นส่วนหนึ่งของสัญญาเช่านี้ด้วย</p>
          <p class="indent"><strong>ข้อ 6.</strong> ค่าน้ำประปา ค่ากระแสไฟฟ้า ผู้เช่าจะต้องชำระค่าน้ำประปาและค่ากระแสไฟฟ้าให้แก่ผู้ให้เช่าตามจำนวนที่ใช้ในแต่ละเดือนตามมาตรวัดที่ได้ติดตั้งไว้หน้าห้องของผู้เช่า มิเตอร์น้ำเริ่มต้น <strong>${rental.initialWaterMeter / 100}</strong> มิเตอร์ไฟเริ่มต้น <strong>${rental.initialElectricityMeter / 100}</strong> ตามอัตราที่หอพักกำหนด ณ รอบบิลนั้น ๆ</p>
          <p class="indent"><strong>ข้อ 7.</strong> การพักอาศัย การเช่าห้องพักตามข้อ 1 เพื่อวัตถุประสงค์เฉพาะให้ผู้เช่าพักอาศัยเท่านั้น ผู้เช่าจะนำบุคคลอื่นเข้ามาพักอาศัยไม่ได้ เว้นแต่จะได้รับความยินยอมจากผู้ดูแลหอพักก่อน</p>
          <p class="indent"><strong>ข้อ 8.</strong> ห้ามการทำอาหารโดยใช้เตาแก๊ส หรืออุปกรณ์ไฟฟ้าที่เป็นอันตรายในห้องพัก</p>
          <p class="indent"><strong>ข้อ 9.</strong> สิ่งอำนวยความสะดวกในหอพักหรือสิ่งอำนวยความสะดวกต่าง ๆ ในหอพัก เช่น โทรศัพท์ วิทยุ เกมส์ของเล่น ฯลฯ ซึ่งผู้ให้เช่าจัดบริการไว้ให้เป็นส่วนรวม ผู้เช่าจะต้องใช้ร่วมกับบุคคลอื่น และจะต้องใช้ด้วยความระมัดระวังเยี่ยงวิญญูชนพึงใช้ทรัพย์ของตน หากผู้เช่าทำให้ทรัพย์สินเสียหายไม่ว่าจะโดยจงใจหรือประมาทเลินเล่อก็ตาม ผู้เช่าจะต้องรับผิดในความเสียหายนั้นจนเต็มจำนวน</p>
          <p class="indent"><strong>ข้อ 10.</strong> การปฏิบัติตัวของผู้เช่า ผู้เช่าต้องปฏิบัติตนให้อยู่ในฐานะผู้เช่าที่ดี หากผู้เช่าได้กระทำการใด ๆ อันก่อให้เกิดความเสียหายต่อผู้เช่าคนอื่น หรือต่อผู้ให้เช่า หรือในกรณีที่ผู้เช่าคนอื่นหรือผู้ให้เช่าไม่สามารถอยู่ร่วมกับผู้เช่าได้โดยปกติสุข ผู้ให้เช่ามีสิทธิบอกเลิกสัญญาเช่าได้ทันที และผู้เช่าต้องชำระค่าเสียหายที่เกิดขึ้นทั้งหมด โดยสละสิทธิเรียกร้องใด ๆ จากผู้ให้เช่า</p>
          <p class="indent"><strong>ข้อ 11.</strong> การละทิ้งห้องพัก ในกรณีที่ผู้เช่าจะไม่อยู่ที่ห้องพักเป็นเวลาติดต่อเกินกว่า 5 วัน ผู้เช่าต้องมีหนังสือแจ้งให้ผู้ดูแลหอพักทราบล่วงหน้าไม่น้อยกว่า 2 วัน</p>
          <p class="indent"><strong>ข้อ 12.</strong> การตรวจตราทรัพย์ ผู้เช่ายินยอมให้ผู้ให้เช่า หรือตัวแทนของผู้ให้เช่าตรวจตราห้องพักได้ตามสมควร</p>
          <p class="indent"><strong>ข้อ 13.</strong> การเลิกสัญญาก่อนครบกำหนดระยะเวลาการเช่า โดยผู้เช่าในกรณีที่ผู้เช่าประสงค์จะเลิกสัญญาเช่าก่อนครบกำหนดระยะเวลาการเช่าตามข้อ 3 ผู้เช่าจะต้องมีคำบอกกล่าวเป็นหนังสือไปยังผู้ให้เช่าทราบไม่น้อยกว่า 30 วัน ทั้งนี้ผู้เช่าไม่ผิดนัดหรือค้างชำระค่าเช่าและมีเหตุจำเป็นอันสมควร</p>
          <p class="indent"><strong>ข้อ 14.</strong> การผิดสัญญา ในกรณีที่ผู้เช่าผิดสัญญาเช่าไม่ว่าข้อหนึ่งข้อใดหรือหลายข้อรวมกัน ผู้ให้เช่าจะบอกกล่าวเป็นหนังสือให้ผู้เช่าปฏิบัติให้ถูกต้องตามสัญญาภายในระยะเวลาอย่างน้อยสามสิบวันนับแต่ผู้เช่าได้รับหนังสือ และผู้เช่าละเลยไม่ปฏิบัติตามหนังสือบอกกล่าวนั้น ผู้ให้เช่ามีสิทธิบอกเลิกสัญญาได้</p>
          <p class="indent"><strong>ข้อ 15.</strong> เมื่อครบกำหนดสัญญาเช่านี้ถือว่าสัญญาเป็นอันยกเลิก แต่หากผู้เช่าประสงค์จะเช่าต่อโดยไม่ได้ยกเลิกสัญญาถือว่าสัญญามีผลบังคับต่อไปอีกหนึ่งเดือนถัดไป</p>
          <p class="indent">สัญญานี้ทำขึ้นสองฉบับ มีข้อความถูกต้องตรงกัน คู่สัญญาได้อ่านและเข้าใจข้อความดีแล้ว เห็นว่าสมบูรณ์ถูกต้อง จึงได้ลงลายมือชื่อไว้เป็นสำคัญต่อหน้าพยาน</p>
          <div class="sign">
            <div><div class="sign-line">ลงชื่อ .................................................... ผู้เช่า</div>( ${escapeHtml(rental.tenantName)} )</div>
            <div><div class="sign-line">ลงชื่อ .................................................... ผู้ให้เช่า</div>( ${escapeHtml(dormInfo.value.manager)} )</div>
            <div><div class="sign-line">ลงชื่อ .................................................... พยาน</div>( .................................................... )</div>
            <div><div class="sign-line">ลงชื่อ .................................................... พยาน</div>( .................................................... )</div>
          </div>
        </td></tr></tbody>
        <tfoot><tr><td><div class="page-space"></div></td></tr></tfoot>
      </table>
    </main>
  </body></html>`)
  documentWindow.document.close()
}

// script setup เปิดให้ template ใช้ตัวแปรและฟังก์ชันด้านบนได้โดยตรง
</script>

<template>
  <main class="rental-page">
    <h1>สัญญาเช่า</h1>

    <section class="panel">
      <h2>สร้างสัญญาเช่า</h2>
      <form @submit.prevent="addRental">
        <div class="fields">
          <!-- เปลี่ยนวิธีแล้วล้างข้อมูลของวิธีก่อนหน้า -->
          <div class="field">
            <label for="rental-mode">วิธีสร้างสัญญา</label>
            <select id="rental-mode" v-model="mode" @change="resetForm">
              <option value="booking">สร้างจากรายการจอง</option>
              <option value="direct">กรอกสัญญาโดยตรง</option>
            </select>
          </div>

          <!-- แสดงส่วนนี้เมื่อเลือกสร้างจากการจอง -->
          <template v-if="mode === 'booking'">
            <div class="field">
              <label for="booking-room">รายการจอง</label>
              <select
                id="booking-room"
                v-model="selectedRoom"
                required
                @change="fillFromBooking"
              >
                <option value="" disabled>เลือกรายการจอง</option>
                <option
                  v-for="booking in pendingBookings"
                  :key="booking.roomNumber"
                  :value="booking.roomNumber"
                >
                  {{ booking.roomNumber }} — {{ booking.guestName }}
                </option>
              </select>
              <p v-if="!pendingBookings.length">
                ยังไม่มีรายการจองที่รอทำสัญญา
              </p>
            </div>
          </template>

          <!-- แสดงส่วนนี้เมื่อเลือกกรอกโดยตรง -->
          <template v-else>
            <div class="field">
              <label for="rental-room">ห้องว่าง</label>
              <select id="rental-room" v-model="form.roomNumber" required>
                <option value="" disabled>เลือกห้อง</option>
                <option
                  v-for="roomNumber in directRooms"
                  :key="roomNumber"
                  :value="roomNumber"
                >
                  {{ roomNumber }}
                </option>
              </select>
              <p v-if="!directRooms.length">
                ไม่มีห้องว่างสำหรับทำสัญญาโดยตรง
              </p>
            </div>
          </template>

          <!-- v-model อ่านและแก้ค่าของ form ใน rentals.vue -->
          <div class="field">
            <label for="tenant-name">ชื่อผู้เช่า</label>
            <input id="tenant-name" v-model="form.tenantName" required>
          </div>

          <div class="field">
            <label for="rental-start">วันเริ่มสัญญา</label>
            <input
              id="rental-start"
              v-model="form.startDate"
              type="date"
              required
            >
          </div>

          <div class="field">
            <label for="tenant-phone">เบอร์โทรผู้เช่า</label>
            <input id="tenant-phone" v-model="form.tenantPhone" type="tel" required>
          </div>

          <div class="field">
            <label for="tenant-id-card">เลขบัตรประชาชน</label>
            <input id="tenant-id-card" v-model="form.tenantIdCard" required>
          </div>

          <div class="field">
            <label for="emergency-contact">ผู้ติดต่อฉุกเฉิน (ชื่อและเบอร์โทร)</label>
            <input id="emergency-contact" v-model="form.emergencyContact" required>
          </div>

          <div class="field">
            <label for="initial-water">มิเตอร์น้ำเริ่มต้น</label>
            <input id="initial-water" v-model="form.initialWaterMeter" type="number" min="0" step="0.01" required>
          </div>

          <div class="field">
            <label for="initial-electricity">มิเตอร์ไฟเริ่มต้น</label>
            <input id="initial-electricity" v-model="form.initialElectricityMeter" type="number" min="0" step="0.01" required>
          </div>

          <div class="field">
            <label for="security-deposit">เงินประกันรวมตามสัญญา (บาท)</label>
            <input id="security-deposit" v-model="form.securityDeposit" type="number" min="0" step="0.01" required>
          </div>

          <div class="field">
            <label for="minimum-months">จำนวนเดือนขั้นต่ำตามสัญญา</label>
            <input id="minimum-months" v-model="form.minimumMonths" type="number" min="1" step="1" required>
          </div>
        </div>

        <!-- แสดงเงินจองจากรายการเดิม เพื่อให้เห็นจำนวนที่จะนำไปหักจากเงินประกัน -->
        <div class="summary-box">
          <p>เงินจองที่นำมาหัก: <strong>{{ money(reservationDepositCents) }}</strong></p>
          <template v-if="depositPreview?.dueCents">
            <p>ต้องรับเงินประกันส่วนที่เหลือ <strong>{{ money(depositPreview.dueCents) }} บาท</strong> ให้ครบก่อนบันทึกสัญญา</p>
            <label class="confirm-check">
              <input v-model="form.securityReceivedConfirmed" type="checkbox" required>
              <span>ยืนยันว่าได้รับเงินประกันส่วนที่เหลือครบแล้ว</span>
            </label>
          </template>
          <p v-if="depositPreview" :class="{ 'warn-text': depositPreview.exceedsSecurity }">
            <template v-if="depositPreview.exceedsSecurity">เงินประกันรวมต้องไม่น้อยกว่าเงินจองที่รับแล้ว ({{ money(reservationDepositCents) }})</template>
            <template v-else-if="depositPreview.dueCents > 0">ต้องชำระเงินประกันส่วนที่เหลือให้ครบก่อนบันทึกสัญญา</template>
            <template v-else>เงินจองครอบคลุมเงินประกันแล้ว</template>
          </p>
        </div>

        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <div class="actions">
          <button type="submit" class="primary-btn">เพิ่มสัญญา</button>
        </div>
      </form>
    </section>

    <section class="panel">
    <h2>สัญญาปัจจุบัน</h2>
    <p v-if="!activeRentals.length" class="empty-state">ยังไม่มีรายการสัญญาเช่า</p>

    <!-- ตารางอ่านรายการจาก rentals ที่ใช้ร่วมกัน -->
      <div v-else class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col">เลขห้อง</th>
          <th scope="col">ผู้เช่า</th>
          <th scope="col">วันเริ่มสัญญา</th>
          <th scope="col">เงินประกัน</th>
          <th scope="col">เงื่อนไขสัญญา</th>
          <th scope="col">เอกสาร</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rental in activeRentals" :key="rental.id">
          <td>{{ rental.roomNumber }}</td>
          <td>{{ rental.tenantName }}</td>
          <td>{{ rental.startDate }}</td>
          <td>รวม {{ money(rental.securityDepositCents) }} · รับแล้ว {{ money(rental.securityDepositCents - rental.securityBalanceCents) }} · คงค้าง {{ money(rental.securityBalanceCents) }}</td>
          <td>{{ rental.minimumMonths }} เดือน · เงื่อนไขเงินประกันระบุในสัญญา</td>
          <td><button type="button" class="secondary-btn" @click="printRental(rental)">พิมพ์สัญญา</button></td>
        </tr>
      </tbody>
    </table>
    </div>
    </section>

    <section class="panel">
    <h2>ประวัติสัญญาที่คืนห้องแล้ว</h2>
    <p v-if="!closedRentals.length" class="empty-state">ยังไม่มีประวัติคืนห้อง</p>
    <ul v-else class="history-list">
      <li v-for="rental in closedRentals" :key="rental.id">
        สัญญา #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}
        · เริ่ม {{ rental.startDate }} · คืน {{ rental.returnDate }} · ประกัน {{ money(rental.securityDepositCents) }} · ขั้นต่ำ {{ rental.minimumMonths }} เดือน
      </li>
    </ul>
    </section>
  </main>
</template>

<style scoped>

.rental-page {
  max-width: 72rem;
  display: grid;
  gap: 1.25rem;
}

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: .85rem;
  padding: 1.25rem;
  display: grid;
  gap: 1rem;
}

.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: .85rem;
  align-items: start;
}

.field {
  display: grid;
  gap: .35rem;
  font-size: .86rem;
  font-weight: 500;
   align-content: start;
}

.field input,
.field select {
  min-width: 0;
  width: 100%;
  min-height: 2.75rem;
  padding: .55rem .75rem;
  border: 1px solid var(--border);
  border-radius: .55rem;
  background: var(--surface);
  color: var(--ink);
  font: inherit;
}
.summary-box { 
  display: grid;
  gap: .45rem;
  margin-top: 1rem;
  padding: .85rem 1rem;
  border: 1px solid var(--border);
  border-radius: .65rem;
  background: var(--bg);
  font-size: .9rem;
 }
.summary-box p { 
  margin: 0; 
}
.confirm-check {
  display: inline-flex;
  align-items: center;
  gap: .5rem;
  font-weight: 600;
  cursor: pointer;
  }
.warn-text {
  color: var(--danger-ink);
  font-weight: 600;
  }
.alert-box.error {
  margin: .85rem 0 0;
  padding: .65rem .85rem;
  border-radius: .55rem;
  background: var(--danger-bg);
  color: var(--danger-ink);
  font-size: .88rem;
  font-weight: 500;
  }
.actions {
  margin-top: 1rem;
  }
.primary-btn {
   min-height: 2.75rem;
    padding: .55rem 1.25rem;
     border: 0;
      border-radius: .55rem;
       background: var(--cta);
        color: #ffffff; font: inherit;
         font-weight: 600; cursor: pointer;
         }
.primary-btn:hover {
   background: var(--cta-hover);
   }
.table-wrap {
   overflow-x: auto;
    border: 1px solid var(--border);
     border-radius: .65rem;
     }
table {
   width: 100%;
   border-collapse: collapse;
    min-width: 40rem;
   }
thead {
   background: var(--bg); 
  }
th, td {
   padding: .75rem .85rem;
    border-bottom: 1px solid var(--border);
     text-align: left; font-size: .9rem;
     }
tbody tr:last-child td {
   border-bottom: 0; 
  }
.secondary-btn {
   min-height: 2.5rem;
    padding: .45rem .9rem;
     border: 1px solid var(--border);
      border-radius: .55rem;
       background: var(--surface);
        color: var(--ink);
         font: inherit; 
         font-weight: 600;
          cursor: pointer;
         }
.secondary-btn:hover {
   background: var(--bg);
   }
.empty-state {
   margin: 0;
    padding: 1.25rem;
     border-radius: .65rem;
      background: var(--bg);
       color: var(--muted);
        text-align: center;
       }
.history-list {
   margin: 0;
    padding-left: 1.25rem;
     display: grid;
      gap: .45rem;
       font-size: .9rem;
        }
</style>
