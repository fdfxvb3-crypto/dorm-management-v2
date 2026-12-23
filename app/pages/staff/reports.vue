<script setup lang="ts">
import { computed, ref } from 'vue'
import { useState } from '#app'
import { useDemoBilling, type DemoInvoice } from '~/composables/useDemoBilling'
import { useDemoExpenses } from '~/composables/useDemoExpenses'
import type { DemoExpense } from '~/utils/demoExpenses'
import { dateNumber, money, thaiToday } from '~/utils/demoBilling'
import { useDormDemo } from '~/composables/useDormDemo'
import { useDemoCheckout } from '~/composables/useDemoCheckout'

// อ่านข้อมูลชุดเดียวกับหน้าบิลและรายจ่าย ไม่สร้างรายการอีกชุด
const { invoices, total } = useDemoBilling()
const { expenses } = useDemoExpenses()
const { rooms, bookings, rentals, availableRooms } = useDormDemo()
const { records: checkoutRecords } = useDemoCheckout()

// เริ่มแสดงตั้งแต่ต้นเดือนถึงวันนี้ตามเวลาไทย
const reportDay = useState('demo-report-day', () => thaiToday())
const period = ref({
  startDate: reportDay.value.slice(0, 7) + '-01',
  endDate: reportDay.value,
})

// อ่านข้อมูลและคืนผลสรุป ไม่เปลี่ยนสถานะบิลหรือรายจ่าย
function summarizeTransactions(
  bills: readonly DemoInvoice[],
  costs: readonly DemoExpense[],
  startDate: string,
  endDate: string,
) {
  // dateNumber ตรวจด้วยว่าวันที่มีอยู่จริง
  if (dateNumber(startDate) > dateNumber(endDate)) {
    throw new Error('วันเริ่มต้นต้องไม่หลังวันสิ้นสุด')
  }

  // รวมทั้งวันเริ่มต้นและวันสิ้นสุด
  function inRange(date: string) {
    return date >= startDate && date <= endDate
  }

  // มี payment เท่านั้นจึงนับเป็นรายรับ
  // ใช้วันรับเงินจริง ไม่ใช้วันออกบิลหรือวันที่ส่งสลิป
  const paidInvoices = bills.filter(bill => {
    if (!bill.payment) return false
    return inRange(thaiToday(new Date(bill.payment.paidAt)))
  })

  // รายจ่ายนับตามวันที่เกิดรายการ และต้องอนุมัติแล้ว
  const approvedExpenses = costs.filter(cost =>
    cost.status === 'APPROVED' && inRange(cost.expenseDate),
  )

  // amountCents เป็นยอดรับเงินจริงที่รวมค่าปรับแล้ว
  // จึงไม่คำนวณค่าปรับมาบวกซ้ำ
  const incomeCents = paidInvoices.reduce(
    (sum, bill) => sum + (bill.payment?.amountCents ?? 0),
    0,
  )

  const expenseCents = approvedExpenses.reduce(
    (sum, cost) => sum + cost.amountCents,
    0,
  )

  // คืนทั้งรายการรายละเอียดและยอดรวมให้หน้าจอ
  return {
    paidInvoices,
    approvedExpenses,
    incomeCents,
    expenseCents,
    differenceCents: incomeCents - expenseCents,
  }
}

// เปลี่ยนวันที่หรือข้อมูลร่วมเมื่อไร รายงานคำนวณใหม่
const report = computed(() => {
  try {
    return {
      data: summarizeTransactions(
        invoices.value,
        expenses.value,
        period.value.startDate,
        period.value.endDate,
      ),
      error: '',
    }
  } catch (error) {
    // วันที่ผิดให้แสดงข้อความ แทนการแสดงยอดเก่าค้างไว้
    return {
      data: null,
      error: (error as Error).message,
    }
  }
})

type ReportTab = 'FINANCE' | 'OUTSTANDING' | 'ROOMS' | 'BOOKINGS' | 'RENTALS' | 'CHECKOUTS'
const reportTabs: { id: ReportTab; label: string }[] = [
  { id: 'FINANCE', label: 'รายรับ–รายจ่าย' },
  { id: 'OUTSTANDING', label: 'ยอดค้างชำระ' },
  { id: 'ROOMS', label: 'สถานะห้องว่าง' },
  { id: 'BOOKINGS', label: 'การจอง' },
  { id: 'RENTALS', label: 'สัญญาเช่า' },
  { id: 'CHECKOUTS', label: 'การคืนห้อง' },
]
const activeTab = ref<ReportTab>('FINANCE')

// คัดบิลที่ยังไม่ยกเลิก ยังไม่รับชำระ และยังมีหนี้คงเหลือ
const unpaidInvoices = computed(() =>
  invoices.value.filter(bill =>
    !bill.voided
    && !bill.payment
    && (!bill.checkoutSettlement || bill.checkoutSettlement.remainingCents > 0),
  ),
)

const outstandingCents = computed(() =>
  unpaidInvoices.value.reduce((sum, bill) => sum + total(bill, reportDay.value), 0),
)

const roomSummary = computed(() => ({
  total: rooms.value.length,
  vacant: rooms.value.filter(room => room.status === 'VACANT').length,
  occupied: rooms.value.filter(room => room.status === 'OCCUPIED').length,
  maintenance: rooms.value.filter(room => room.status === 'MAINTENANCE').length,
  readyNumbers: availableRooms.value,
}))

// ปุ่มเดือนปัจจุบันเปลี่ยนช่วงวันที่ ไม่แก้ข้อมูลการเงิน
function resetPeriod() {
  reportDay.value = thaiToday()
  period.value = {
    startDate: reportDay.value.slice(0, 7) + '-01',
    endDate: reportDay.value,
  }
}
const printError = ref('')

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
}
function buildReportBody(): string {
  if (activeTab.value === 'FINANCE') {
    const data = report.value.data
    if (!data) throw new Error(report.value.error || 'กรุณาตรวจสอบช่วงวันที่ก่อนพิมพ์รายงาน')
    const incomeRows = data.paidInvoices.map(bill => bill.payment
      ? `<tr><td>บิล #${bill.id}</td><td>ห้อง ${escapeHtml(bill.roomNumber)}</td><td>${escapeHtml(bill.tenantName)}</td><td>${thaiToday(new Date(bill.payment.paidAt))}</td><td class="num">${money(bill.payment.amountCents)}</td></tr>`
      : '').join('')
    const expenseRows = data.approvedExpenses.map(cost =>
      `<tr><td>${escapeHtml(cost.code)}</td><td>${escapeHtml(cost.category)}</td><td>${escapeHtml(cost.description)}</td><td>${escapeHtml(cost.expenseDate)}</td><td class="num">${money(cost.amountCents)}</td></tr>`,
    ).join('')
    return `
      <div class="meta">ช่วงวันที่ ${escapeHtml(period.value.startDate)} ถึง ${escapeHtml(period.value.endDate)} · พิมพ์เมื่อ ${escapeHtml(reportDay.value)}</div>
      <div class="kpi-row">
        <div><span>รับชำระแล้ว</span><strong>${money(data.incomeCents)}</strong></div>
        <div><span>รายจ่ายที่อนุมัติ</span><strong>${money(data.expenseCents)}</strong></div>
        <div><span>ผลต่าง</span><strong>${money(data.differenceCents)}</strong></div>
      </div>
      <p class="note">รายรับนับตามวันรับเงิน รายจ่ายนับตามวันที่เกิดรายการที่อนุมัติแล้ว ผลต่างยังไม่ใช่กำไรสุทธิและไม่รวมเงินประกัน</p>
      <h2>รายการรับชำระ (${data.paidInvoices.length} รายการ)</h2>
      <table><thead><tr><th>เลขบิล</th><th>ห้อง</th><th>ผู้เช่า</th><th>วันรับเงิน</th><th class="num">จำนวนเงิน</th></tr></thead>
      <tbody>${incomeRows || '<tr><td colspan="5" class="empty">ไม่มีรายการรับเงินในช่วงนี้</td></tr>'}</tbody></table>
      <h2>รายการรายจ่ายที่อนุมัติ (${data.approvedExpenses.length} รายการ)</h2>
      <table><thead><tr><th>รหัส</th><th>หมวด</th><th>รายละเอียด</th><th>วันที่</th><th class="num">จำนวนเงิน</th></tr></thead>
      <tbody>${expenseRows || '<tr><td colspan="5" class="empty">ไม่มีรายจ่ายที่อนุมัติในช่วงนี้</td></tr>'}</tbody></table>`
  }

  if (activeTab.value === 'OUTSTANDING') {
    const rows = unpaidInvoices.value.map(bill =>
      `<tr><td>บิล #${bill.id}</td><td>ห้อง ${escapeHtml(bill.roomNumber)}</td><td>${escapeHtml(bill.tenantName)}</td><td>${escapeHtml(bill.dueDate)}</td><td class="num">${money(total(bill, reportDay.value))}</td></tr>`,
    ).join('')
    return `
      <div class="meta">ข้อมูลยอดค้างชำระ ณ วันที่ ${escapeHtml(reportDay.value)}</div>
      <div class="kpi-row">
        <div><span>บิลค้างชำระ</span><strong>${unpaidInvoices.value.length} ใบ</strong></div>
        <div><span>ยอดค้างรวม</span><strong>${money(outstandingCents.value)}</strong></div>
      </div>
      <h2>รายการบิลค้างชำระ</h2>
      <table><thead><tr><th>เลขบิล</th><th>ห้อง</th><th>ผู้เช่า</th><th>ครบกำหนด</th><th class="num">ยอดรวมปัจจุบัน</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5" class="empty">ไม่มีบิลค้างชำระ</td></tr>'}</tbody></table>`
  }

   if (activeTab.value === 'ROOMS') {
    const groups: { title: string; status: 'VACANT' | 'OCCUPIED' | 'MAINTENANCE' }[] = [
      { title: 'หมวดห้องว่าง', status: 'VACANT' },
      { title: 'หมวดห้องมีผู้เช่า', status: 'OCCUPIED' },
      { title: 'หมวดห้องปรับปรุง', status: 'MAINTENANCE' },
    ]
    const tablesHtml = groups.map(group => {
      const list = rooms.value.filter(room => room.status === group.status)
      const rows = list.map(room =>
        `<tr><td>ห้อง ${escapeHtml(room.number)}</td><td>ชั้น ${escapeHtml(room.floor || '—')}</td><td>${escapeHtml(room.type)}</td><td class="num">${money(room.rent * 100)}</td><td>${escapeHtml(room.equipment.join(', ') || '—')}</td></tr>`,
      ).join('')
      return `
        <h2>${group.title} (${list.length} ห้อง)</h2>
        <table><thead><tr><th>เลขห้อง</th><th>ชั้น</th><th>ประเภท</th><th class="num">ค่าเช่า/เดือน</th><th>อุปกรณ์</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="empty">ไม่มีห้องในหมวดนี้</td></tr>'}</tbody></table>`
    }).join('')
    return `
      <div class="meta">ข้อมูลสถานะห้องพัก ณ วันที่ ${escapeHtml(reportDay.value)}</div>
      <div class="kpi-row">
        <div><span>ห้องทั้งหมด</span><strong>${roomSummary.value.total}</strong></div>
        <div><span>ห้องว่าง</span><strong>${roomSummary.value.vacant}</strong></div>
        <div><span>มีผู้เช่า</span><strong>${roomSummary.value.occupied}</strong></div>
        <div><span>ปรับปรุง</span><strong>${roomSummary.value.maintenance}</strong></div>
      </div>
      ${tablesHtml}`
  }

  if (activeTab.value === 'BOOKINGS') {
    const bookingRows = bookings.value.map(b =>
      `<tr><td>จอง #${b.id}</td><td>ห้อง ${escapeHtml(b.roomNumber)}</td><td>${escapeHtml(b.guestName)}</td><td>${escapeHtml(b.moveInDate)}</td><td>${escapeHtml(b.status)}</td></tr>`,
    ).join('')
    return `
      <div class="meta">ข้อมูลการจอง ณ วันที่ ${escapeHtml(reportDay.value)}</div>
      <h2>รายการจอง (${bookings.value.length} รายการ)</h2>
      <table><thead><tr><th>รหัส</th><th>ห้อง</th><th>ผู้จอง</th><th>วันเข้า</th><th>สถานะ</th></tr></thead>
      <tbody>${bookingRows || '<tr><td colspan="5" class="empty">ยังไม่มีรายการจอง</td></tr>'}</tbody></table>`
  }

  if (activeTab.value === 'RENTALS') {
    const rentalRows = rentals.value.map(r =>
      `<tr><td>สัญญา #${r.id}</td><td>ห้อง ${escapeHtml(r.roomNumber)}</td><td>${escapeHtml(r.tenantName)}</td><td>${escapeHtml(r.startDate)}</td><td>${escapeHtml(r.status)}</td></tr>`,
    ).join('')
    return `
      <div class="meta">ข้อมูลสัญญาเช่า ณ วันที่ ${escapeHtml(reportDay.value)}</div>
      <h2>รายการสัญญาเช่า (${rentals.value.length} รายการ)</h2>
      <table><thead><tr><th>รหัส</th><th>ห้อง</th><th>ผู้เช่า</th><th>วันเริ่ม</th><th>สถานะ</th></tr></thead>
      <tbody>${rentalRows || '<tr><td colspan="5" class="empty">ยังไม่มีสัญญาเช่า</td></tr>'}</tbody></table>`
  }

  const checkoutRows = checkoutRecords.value.map(c =>
    `<tr><td>คืน #${c.id}</td><td>ห้อง ${escapeHtml(c.roomNumber)}</td><td>${escapeHtml(c.tenantName)}</td><td>${escapeHtml(c.returnDate)}</td><td class="num">${money(c.debtRemainingCents)}</td><td class="num">${money(c.refundDueCents)} (${escapeHtml(c.refundStatus)})</td></tr>`,
  ).join('')
  return `
    <div class="meta">ข้อมูลการคืนห้อง ณ วันที่ ${escapeHtml(reportDay.value)}</div>
    <h2>รายการคืนห้อง (${checkoutRecords.value.length} รายการ)</h2>
    <table><thead><tr><th>รหัส</th><th>ห้อง</th><th>ผู้เช่า</th><th>วันคืน</th><th class="num">หนี้คงเหลือ</th><th class="num">คืนประกัน</th></tr></thead>
    <tbody>${checkoutRows || '<tr><td colspan="6" class="empty">ยังไม่มีรายการคืนห้อง</td></tr>'}</tbody></table>`
}

function printReport() {
  printError.value = ''
  const tabLabel = reportTabs.find(tab => tab.id === activeTab.value)?.label ?? 'รายงาน'
  let bodyHtml = ''
  try {
    bodyHtml = buildReportBody()
  } catch (error) {
    printError.value = (error as Error).message
    return
  }

  const documentWindow = window.open('', '_blank', 'width=920,height=980')
  if (!documentWindow) {
    printError.value = 'เบราว์เซอร์ปิดกั้นหน้าพิมพ์ กรุณาอนุญาตหน้าต่างป๊อปอัปแล้วลองใหม่'
    return
  }

  documentWindow.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>รายงาน${escapeHtml(tabLabel)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; color: #111827; font-family: 'TH Sarabun New', 'Sarabun', 'IBM Plex Sans Thai', system-ui, sans-serif; font-size: 14px; line-height: 1.6; }
    .print-bar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 20px; background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif; }
    .print-actions { display: flex; gap: 8px; }
    .btn { padding: 8px 16px; border-radius: 6px; font: inherit; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
    .btn-primary { background: #0f5c5c; color: #ffffff; }
    .btn-ghost { background: transparent; color: #cbd5e1; border-color: #334155; }
    .sheet { width: 210mm; min-height: 297mm; margin: 20px auto; padding: 16mm 18mm; background: #ffffff; box-shadow: 0 8px 30px rgba(15, 23, 42, .16); }
    .print-frame { width: 100%; border-collapse: collapse; }
    .print-frame > thead td, .print-frame > tbody > tr > td, .print-frame > tfoot td { padding: 0; border: 0; }
    .page-space { display: none; }
    h1 { text-align: center; font-size: 20px; margin: 0 0 4px; }
    .meta { text-align: right; font-size: 13px; color: #4b5563; margin: 0 0 14px; }
    h2 { font-size: 15px; margin: 16px 0 6px; }
    .note { font-size: 12.5px; color: #4b5563; margin: 8px 0 12px; }
    .kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 0 0 12px; }
    .kpi-row > div { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
    .kpi-row span { display: block; font-size: 12px; color: #4b5563; }
    .kpi-row strong { font-size: 16px; font-variant-numeric: tabular-nums; }
    table:not(.print-frame) { width: 100%; border-collapse: collapse; margin: 0 0 12px; font-size: 13px; }
    table:not(.print-frame) th, table:not(.print-frame) td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
    table:not(.print-frame) th { background: #f8fafc; font-weight: 600; }
    .num { text-align: right !important; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .empty { text-align: center !important; color: #6b7280; }
    .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 36px; text-align: center; break-inside: avoid; }
    @media print {
      body { background: #ffffff; }
      .print-bar { display: none; }
      .sheet { width: auto; min-height: auto; margin: 0; padding: 0 18mm; box-shadow: none; }
      .page-space { display: block; height: 16mm; }
    }
  </style></head>
  <body>
    <div class="print-bar">
      <span>ตัวอย่างเอกสาร A4 · รายงาน${escapeHtml(tabLabel)}</span>
      <div class="print-actions">
        <button type="button" class="btn btn-primary" onclick="window.print()">พิมพ์เอกสาร / บันทึก PDF</button>
        <button type="button" class="btn btn-ghost" onclick="window.close()">ปิดหน้าต่าง</button>
      </div>
    </div>
    <main class="sheet">
      <table class="print-frame">
        <thead><tr><td><div class="page-space"></div></td></tr></thead>
        <tbody><tr><td>
          <h1>ระบบบริหารจัดการหอพัก — รายงาน${escapeHtml(tabLabel)}</h1>
          ${bodyHtml}
        </td></tr></tbody>
        <tfoot><tr><td><div class="page-space"></div></td></tr></tfoot>
      </table>
    </main>
  </body></html>`)
  documentWindow.document.close()
}
</script>

<template>
  <main class="reports-page">
        <header class="page-header">
      <div>
        <h1>รายงานหอพัก</h1>
        <p class="subtitle">สรุปรายรับ–รายจ่าย ยอดค้างชำระ สถานะห้อง และความเคลื่อนไหว</p>
      </div>
          <div class="header-pills">
        <p class="count-pill">ข้อมูล ณ {{ reportDay }}</p>
        <button type="button" class="primary-btn" @click="printReport">พิมพ์รายงาน</button>
      </div>
    </header>
    <p v-if="printError" role="alert" class="alert-box error">{{ printError }}</p>

    <!-- ปุ่มสลับดูรายงานทีละหมวด (วนลูปจาก reportTabs) -->
    <nav class="tabs" aria-label="เลือกหมวดรายงาน">
      <button
        v-for="tab in reportTabs"
        :key="tab.id"
        type="button"
        class="tab-btn"
        :class="{ active: activeTab === tab.id }"
        :aria-pressed="activeTab === tab.id"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </nav>
    <!-- หมวดที่ 1: รายรับ–รายจ่าย -->
        <section v-if="activeTab === 'FINANCE'" class="tab-section" aria-label="รายงานรายรับและรายจ่าย">
      <div class="panel">
        <div class="filters">
          <label class="field">
            <span>วันเริ่มต้น</span>
            <input v-model="period.startDate" type="date">
          </label>
          <label class="field">
            <span>วันสิ้นสุด</span>
            <input v-model="period.endDate" type="date">
          </label>
          <button type="button" class="secondary-btn" @click="resetPeriod">เดือนปัจจุบัน</button>
        </div>
        <p v-if="report.error" role="alert" class="alert-box error">{{ report.error }}</p>
        <p class="hint">รายรับนับตามวันรับเงิน รายจ่ายนับตามวันที่เกิดรายการที่อนุมัติแล้ว ผลต่างยังไม่ใช่กำไรสุทธิและไม่รวมเงินประกัน</p>
      </div>

      <template v-if="report.data">
        <div class="kpi-grid">
          <article class="kpi-card">
            <h2>รับชำระแล้ว</h2>
            <strong class="kpi-value ok">{{ money(report.data.incomeCents) }}</strong>
          </article>
          <article class="kpi-card">
            <h2>รายจ่ายที่อนุมัติ</h2>
            <strong class="kpi-value">{{ money(report.data.expenseCents) }}</strong>
          </article>
          <article class="kpi-card">
            <h2>ผลต่าง</h2>
            <strong class="kpi-value" :class="{ ok: report.data.differenceCents > 0, danger: report.data.differenceCents < 0 }">
              {{ money(report.data.differenceCents) }}
            </strong>
          </article>
        </div>
                <section class="panel">
          <div class="card-head">
            <h2>รายการรับชำระ</h2>
            <span class="count-pill">{{ report.data.paidInvoices.length }} รายการ</span>
          </div>
          <p v-if="!report.data.paidInvoices.length" class="empty">ไม่มีรายการรับเงินในช่วงนี้</p>
          <div v-else class="card-list">
            <article v-for="bill in report.data.paidInvoices" :key="bill.id" class="sub-card">
              <template v-if="bill.payment">
                <div class="card-head">
                  <h3>บิล #{{ bill.id }} · ห้อง {{ bill.roomNumber }}</h3>
                  <strong class="amount ok">{{ money(bill.payment.amountCents) }}</strong>
                </div>
                <p class="detail-line">{{ bill.tenantName }}</p>
                <p class="hint">วันรับเงิน {{ thaiToday(new Date(bill.payment.paidAt)) }}</p>
              </template>
            </article>
          </div>
        </section>

        <section class="panel">
          <div class="card-head">
            <h2>รายการรายจ่ายที่อนุมัติ</h2>
            <span class="count-pill">{{ report.data.approvedExpenses.length }} รายการ</span>
          </div>
          <p v-if="!report.data.approvedExpenses.length" class="empty">ไม่มีรายจ่ายที่อนุมัติในช่วงนี้</p>
          <div v-else class="card-list">
            <article v-for="cost in report.data.approvedExpenses" :key="cost.id" class="sub-card">
              <div class="card-head">
                <h3>{{ cost.code }} · {{ cost.category }}</h3>
                <strong class="amount">{{ money(cost.amountCents) }}</strong>
              </div>
              <p class="detail-line">{{ cost.description }}</p>
              <p class="hint">วันที่เกิดรายจ่าย {{ cost.expenseDate }}</p>
            </article>
          </div>
        </section>
      </template>
    </section>

    <!-- หมวดที่ 2: ยอดค้างชำระ -->
    <section v-else-if="activeTab === 'OUTSTANDING'" class="tab-section" aria-label="รายงานยอดค้างชำระ">
      <div class="kpi-grid">
        <article class="kpi-card">
          <h2>บิลค้างชำระ</h2>
          <strong class="kpi-value" :class="{ warn: unpaidInvoices.length > 0 }">{{ unpaidInvoices.length }} ใบ</strong>
        </article>
        <article class="kpi-card">
          <h2>ยอดค้างรวม (ณ {{ reportDay }})</h2>
          <strong class="kpi-value" :class="{ danger: outstandingCents > 0 }">{{ money(outstandingCents) }}</strong>
        </article>
      </div>
      <section class="panel">
        <div class="card-head">
          <h2>รายการบิลค้างชำระ</h2>
          <span class="count-pill">{{ unpaidInvoices.length }} ใบ</span>
        </div>
        <p v-if="!unpaidInvoices.length" class="empty">ไม่มีบิลค้างชำระ</p>
        <div v-else class="card-list">
          <article v-for="bill in unpaidInvoices" :key="bill.id" class="sub-card">
            <div class="card-head">
              <h3>บิล #{{ bill.id }} · ห้อง {{ bill.roomNumber }}</h3>
              <strong class="amount danger">{{ money(total(bill, reportDay)) }}</strong>
            </div>
            <p class="detail-line">{{ bill.tenantName }}</p>
            <p class="hint">ครบกำหนด {{ bill.dueDate }}</p>
          </article>
        </div>
      </section>
    </section>

    <!-- หมวดที่ 3: สถานะห้องว่าง -->
    <section v-else-if="activeTab === 'ROOMS'" class="tab-section" aria-label="รายงานสถานะห้องพัก">
      <div class="kpi-grid">
        <article class="kpi-card">
          <h2>ห้องทั้งหมด</h2>
          <strong class="kpi-value">{{ roomSummary.total }}</strong>
        </article>
        <article class="kpi-card">
          <h2>ห้องว่าง</h2>
          <strong class="kpi-value ok">{{ roomSummary.vacant }}</strong>
        </article>
        <article class="kpi-card">
          <h2>มีผู้เช่า</h2>
          <strong class="kpi-value">{{ roomSummary.occupied }}</strong>
        </article>
        <article class="kpi-card">
          <h2>ปรับปรุง</h2>
          <strong class="kpi-value" :class="{ warn: roomSummary.maintenance > 0 }">{{ roomSummary.maintenance }}</strong>
        </article>
      </div>
      <section class="panel">
        <div class="card-head">
          <h2>ห้องว่างพร้อมรับจอง/ทำสัญญา</h2>
          <span class="count-pill">{{ roomSummary.readyNumbers.length }} ห้อง</span>
        </div>
        <p v-if="!roomSummary.readyNumbers.length" class="empty">ไม่มีห้องว่างพร้อมรับจองในขณะนี้</p>
        <div v-else class="room-pills">
          <span v-for="num in roomSummary.readyNumbers" :key="num" class="status-pill" data-tone="ok">
            ห้อง {{ num }}
          </span>
        </div>
      </section>
    </section>

    <!-- หมวดที่ 4: การจอง -->
    <section v-else-if="activeTab === 'BOOKINGS'" class="panel" aria-label="รายงานการจอง">
        <div class="card-head">
          <h2>การจอง</h2>
          <span class="count-pill">{{ bookings.length }} รายการ</span>
        </div>
        <p v-if="!bookings.length" class="empty">ยังไม่มีรายการจอง</p>
        <div v-else class="card-list">
          <article v-for="booking in bookings" :key="`b-${booking.id}`" class="sub-card">
            <div class="card-head">
              <h3>จอง #{{ booking.id }} · ห้อง {{ booking.roomNumber }}</h3>
              <span class="status-pill" :data-tone="booking.status === 'ACTIVE' ? 'ok' : booking.status === 'CANCELLED' ? 'danger' : 'muted'">
                {{ booking.status }}
              </span>
            </div>
            <p class="detail-line">{{ booking.guestName }}</p>
            <p class="hint">วันเข้า {{ booking.moveInDate }}</p>
          </article>
        </div>
      </section>

    <!-- หมวดที่ 5: สัญญาเช่า -->
    <section v-else-if="activeTab === 'RENTALS'" class="panel" aria-label="รายงานสัญญาเช่า">
        <div class="card-head">
          <h2>สัญญาเช่า</h2>
          <span class="count-pill">{{ rentals.length }} รายการ</span>
        </div>
        <p v-if="!rentals.length" class="empty">ยังไม่มีสัญญาเช่า</p>
        <div v-else class="card-list">
          <article v-for="rental in rentals" :key="`r-${rental.id}`" class="sub-card">
            <div class="card-head">
              <h3>สัญญา #{{ rental.id }} · ห้อง {{ rental.roomNumber }}</h3>
              <span class="status-pill" :data-tone="rental.status === 'ACTIVE' ? 'ok' : 'muted'">
                {{ rental.status }}
              </span>
            </div>
            <p class="detail-line">{{ rental.tenantName }}</p>
            <p class="hint">เริ่มสัญญา {{ rental.startDate }}</p>
          </article>
        </div>
      </section>

    <!-- หมวดที่ 6: การคืนห้อง -->
    <section v-else class="panel" aria-label="รายงานการคืนห้อง">
        <div class="card-head">
          <h2>การคืนห้อง</h2>
          <span class="count-pill">{{ checkoutRecords.length }} รายการ</span>
        </div>
        <p v-if="!checkoutRecords.length" class="empty">ยังไม่มีรายการคืนห้อง</p>
        <div v-else class="card-list">
          <article v-for="record in checkoutRecords" :key="`c-${record.id}`" class="sub-card">
            <div class="card-head">
              <h3>คืนห้อง #{{ record.id }} · ห้อง {{ record.roomNumber }}</h3>
              <span class="status-pill" :data-tone="record.refundDueCents === 0 ? 'muted' : record.refundStatus === 'PENDING' ? 'warn' : 'ok'">
                {{ record.refundStatus }}
              </span>
            </div>
            <p class="detail-line">{{ record.tenantName }} · วันคืน {{ record.returnDate }}</p>
            <p class="hint">หนี้คงเหลือ {{ money(record.debtRemainingCents) }} · คืนประกัน {{ money(record.refundDueCents) }}</p>
          </article>
        </div>
      </section>
  </main>
</template>

<style scoped>
/* โครงสร้างหลัก ส่วนหัว และแถบแท็บสลับหมวด */
.reports-page { max-width: 72rem; display: grid; gap: 1.25rem; color: var(--ink); }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.header-pills { display: flex; flex-wrap: wrap; gap: .5rem; }
.header-pills { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.tabs { display: flex; flex-wrap: wrap; gap: .5rem; }
.tab-btn { min-height: 2.75rem; padding: .5rem 1rem; border: 1px solid var(--border); border-radius: .65rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
.tab-btn:hover { background: var(--primary-soft); border-color: var(--primary); color: var(--primary); }
.tab-btn.active { background: var(--cta); border-color: var(--cta); color: #ffffff; }
.tab-section { display: grid; gap: 1.25rem; }

/* กล่องเนื้อหา ตัวกรองวันที่ และปุ่มรอง */
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.filters { display: flex; flex-wrap: wrap; align-items: end; gap: .85rem; }
.field { display: grid; min-width: 11rem; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field input { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }
.secondary-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: .5rem 1.05rem; border: 1px solid var(--border); border-radius: .6rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: .5rem 1.05rem; border: 0; border-radius: .6rem; background: var(--cta); color: #ffffff; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn:hover { background: var(--bg); }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.hint { margin: 0; font-size: .84rem; color: var(--muted); }
.empty { margin: 0; padding: 1.25rem; border: 1px dashed var(--border); border-radius: .85rem; background: var(--bg); color: var(--muted); font-size: .88rem; text-align: center; }

/* การ์ดตัวเลขสรุป (KPI) */
.kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: 1rem; }
.kpi-card { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.15rem 1.25rem; display: grid; gap: .35rem; }
.kpi-card h2 { margin: 0; font-size: .84rem; font-weight: 500; color: var(--muted); }
.kpi-value { font-size: 1.5rem; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.kpi-value.ok, .amount.ok { color: var(--ok-ink); }
.kpi-value.warn { color: var(--warn-ink); }
.kpi-value.danger, .amount.danger { color: var(--danger-ink); }

/* รายการการ์ดย่อยและป้ายสถานะ */
.card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.card-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: .85rem; }
.sub-card { display: grid; gap: .4rem; align-content: start; padding: 1rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); overflow-wrap: anywhere; }
.sub-card h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.detail-line { margin: 0; font-size: .88rem; font-variant-numeric: tabular-nums; }
.amount { font-size: .98rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
.room-pills { display: flex; flex-wrap: wrap; gap: .5rem; }
.status-pill { display: inline-block; padding: .2rem .65rem; border-radius: 999px; font-size: .78rem; font-weight: 600; }
.status-pill[data-tone='ok'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='warn'] { background: var(--warn-bg); color: var(--warn-ink); }
.status-pill[data-tone='danger'] { background: var(--danger-bg); color: var(--danger-ink); }
.status-pill[data-tone='muted'] { background: var(--divider); color: var(--muted); }
</style>