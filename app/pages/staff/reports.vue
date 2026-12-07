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

type ReportTab = 'FINANCE' | 'OUTSTANDING' | 'ROOMS' | 'OPERATIONS'
const reportTabs: { id: ReportTab; label: string }[] = [
  { id: 'FINANCE', label: 'รายรับ–รายจ่าย' },
  { id: 'OUTSTANDING', label: 'ยอดค้างชำระ' },
  { id: 'ROOMS', label: 'สถานะห้องว่าง' },
  { id: 'OPERATIONS', label: 'จอง / สัญญา / คืนห้อง' },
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
</script>

<template>
  <main class="reports-page">
    <NuxtLink to="/">กลับหน้าแรก</NuxtLink>
    <h1>รายงานหอพัก</h1>
    <p>ข้อมูลตัวอย่าง รีเฟรชแล้วเริ่มใหม่</p>

    <!-- ปุ่มสลับดูรายงานทีละหมวด (วนลูปจาก reportTabs) -->
    <nav class="tabs" aria-label="เลือกหมวดรายงาน">
      <button
        v-for="tab in reportTabs"
        :key="tab.id"
        type="button"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </nav>

    <!-- หมวดที่ 1: รายรับ–รายจ่าย -->
    <section v-if="activeTab === 'FINANCE'" aria-label="รายงานรายรับและรายจ่าย">
      <div class="filters">
        <label>วันเริ่มต้น<input v-model="period.startDate" type="date"></label>
        <label>วันสิ้นสุด<input v-model="period.endDate" type="date"></label>
        <button type="button" @click="resetPeriod">เดือนปัจจุบัน</button>
      </div>
      <p v-if="report.error" role="alert">{{ report.error }}</p>
      <template v-if="report.data">
        <div class="summary">
          <article><h2>รับชำระแล้ว</h2><strong>{{ money(report.data.incomeCents) }}</strong></article>
          <article><h2>รายจ่ายที่อนุมัติ</h2><strong>{{ money(report.data.expenseCents) }}</strong></article>
          <article><h2>ผลต่าง</h2><strong>{{ money(report.data.differenceCents) }}</strong></article>
        </div>
        <p>รายรับนับตามวันรับเงิน รายจ่ายนับตามวันที่เกิดรายการที่อนุมัติแล้ว ผลต่างยังไม่ใช่กำไรสุทธิและไม่รวมเงินประกัน</p>
        <h2>รายการรับชำระ</h2>
        <p v-if="!report.data.paidInvoices.length">ไม่มีรายการรับเงินในช่วงนี้</p>
        <article v-for="bill in report.data.paidInvoices" :key="bill.id">
          <template v-if="bill.payment">
            <h3>บิล #{{ bill.id }} · ห้อง {{ bill.roomNumber }}</h3>
            <p>{{ bill.tenantName }} · รับ {{ money(bill.payment.amountCents) }}</p>
            <p>วันรับเงิน {{ thaiToday(new Date(bill.payment.paidAt)) }}</p>
          </template>
        </article>
        <h2>รายการรายจ่ายที่อนุมัติ</h2>
        <p v-if="!report.data.approvedExpenses.length">ไม่มีรายจ่ายที่อนุมัติในช่วงนี้</p>
        <article v-for="cost in report.data.approvedExpenses" :key="cost.id">
          <h3>{{ cost.code }} · {{ cost.category }}</h3>
          <p>{{ cost.description }} · {{ money(cost.amountCents) }}</p>
          <p>วันที่เกิดรายจ่าย {{ cost.expenseDate }}</p>
        </article>
      </template>
    </section>

    <!-- หมวดที่ 2: ยอดค้างชำระ -->
    <section v-else-if="activeTab === 'OUTSTANDING'" aria-label="รายงานยอดค้างชำระ">
      <div class="summary">
        <article><h2>บิลค้างชำระ</h2><strong>{{ unpaidInvoices.length }} ใบ</strong></article>
        <article><h2>ยอดค้างรวม (ณ {{ reportDay }})</h2><strong>{{ money(outstandingCents) }}</strong></article>
      </div>
      <p v-if="!unpaidInvoices.length">ไม่มีบิลค้างชำระ</p>
      <article v-for="bill in unpaidInvoices" :key="bill.id">
        <h3>บิล #{{ bill.id }} · ห้อง {{ bill.roomNumber }} · {{ bill.tenantName }}</h3>
        <p>ครบกำหนด {{ bill.dueDate }} · ยอดรวมปัจจุบัน <strong>{{ money(total(bill, reportDay)) }}</strong></p>
      </article>
    </section>

    <!-- หมวดที่ 3: สถานะห้องว่าง -->
    <section v-else-if="activeTab === 'ROOMS'" aria-label="รายงานสถานะห้องพัก">
      <div class="summary">
        <article><h2>ห้องทั้งหมด</h2><strong>{{ roomSummary.total }}</strong></article>
        <article><h2>ห้องว่าง</h2><strong>{{ roomSummary.vacant }}</strong></article>
        <article><h2>มีผู้เช่า</h2><strong>{{ roomSummary.occupied }}</strong></article>
        <article><h2>ปรับปรุง</h2><strong>{{ roomSummary.maintenance }}</strong></article>
      </div>
      <p>ห้องว่างพร้อมรับจอง/ทำสัญญา: {{ roomSummary.readyNumbers.length ? roomSummary.readyNumbers.join(', ') : 'ไม่มี' }}</p>
    </section>

    <!-- หมวดที่ 4: จอง / สัญญา / คืนห้อง -->
    <section v-else aria-label="สรุปการจอง สัญญา และคืนห้อง">
      <h2>การจอง ({{ bookings.length }})</h2>
      <p v-if="!bookings.length">ยังไม่มีรายการจอง</p>
      <article v-for="booking in bookings" :key="`b-${booking.id}`">
        <h3>จอง #{{ booking.id }} · ห้อง {{ booking.roomNumber }} · {{ booking.guestName }}</h3>
        <p>วันเข้า {{ booking.moveInDate }} · สถานะ: {{ booking.status }}</p>
      </article>

      <h2>สัญญาเช่า ({{ rentals.length }})</h2>
      <p v-if="!rentals.length">ยังไม่มีสัญญาเช่า</p>
      <article v-for="rental in rentals" :key="`r-${rental.id}`">
        <h3>สัญญา #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</h3>
        <p>เริ่ม {{ rental.startDate }} · สถานะ: {{ rental.status }}</p>
      </article>

      <h2>การคืนห้อง ({{ checkoutRecords.length }})</h2>
      <p v-if="!checkoutRecords.length">ยังไม่มีรายการคืนห้อง</p>
      <article v-for="record in checkoutRecords" :key="`c-${record.id}`">
        <h3>คืนห้อง #{{ record.id }} · ห้อง {{ record.roomNumber }} · {{ record.tenantName }}</h3>
        <p>วันคืน {{ record.returnDate }} · หนี้คงเหลือ {{ money(record.debtRemainingCents) }} · รอคืนประกัน {{ money(record.refundDueCents) }} ({{ record.refundStatus }})</p>
      </article>
    </section>
  </main>
</template>

<style scoped>
.reports-page { max-width: 64rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }
h1 { line-height: 1.65; }
.tabs { display: flex; flex-wrap: wrap; gap: .5rem; margin-block: 1rem; }
.tabs button.active { background: #0f172a; color: #fff; border-color: #0f172a; }
.filters { display: flex; flex-wrap: wrap; align-items: end; gap: 1rem; }
label { display: grid; gap: .4rem; }
input, button { padding: .6rem; font: inherit; border: 1px solid #64748b; border-radius: .35rem; }
button { cursor: pointer; }
.summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: 1rem; }
article { padding: 1rem; margin-block: 1rem; border: 1px solid #cbd5e1; border-radius: .75rem; overflow-wrap: anywhere; }
strong { font-variant-numeric: tabular-nums; font-size: 1.2rem; }
[role="alert"] { color: #b91c1c; }
</style>