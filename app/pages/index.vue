<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDormDemo } from '~/composables/useDormDemo'
import { useDemoAuth } from '~/composables/useDemoAuth'
import { useDemoBilling } from '~/composables/useDemoBilling'
import { useDemoExpenses } from '~/composables/useDemoExpenses'
import { money, thaiToday } from '~/utils/demoBilling'

const { rooms, activeBookings, activeRentals } = useDormDemo()
const { currentUser } = useDemoAuth()
const { invoices } = useDemoBilling()
const { expenses } = useDemoExpenses()
const today = thaiToday()
const billSearch = ref('')

const statusLabels = { VACANT: 'ว่าง', OCCUPIED: 'มีผู้เช่า', MAINTENANCE: 'ปรับปรุง' } as const

const activeBills = computed(() => invoices.value.filter(bill => !bill.voided))
const pendingProofCount = computed(() => activeBills.value.filter(bill => !bill.payment && bill.proof).length)
const overdueCount = computed(() => activeBills.value.filter(bill => !bill.payment && bill.dueDate < today).length)
const unpaidCount = computed(() => activeBills.value.filter(bill => !bill.payment).length)

const kpiCards = computed(() => [
  {
    label: 'ห้องทั้งหมด',
    value: `${rooms.value.length}`,
    caption: `มีผู้เช่า ${rooms.value.filter(r => r.status === 'OCCUPIED').length} · ว่าง ${rooms.value.filter(r => r.status === 'VACANT').length} · ปรับปรุง ${rooms.value.filter(r => r.status === 'MAINTENANCE').length}`,
  },
  {
    label: 'สัญญาที่ใช้งานอยู่',
    value: `${activeRentals.value.length}`,
    caption: `การจองรอเข้าพัก ${activeBookings.value.length} รายการ`,
  },
  {
    label: 'บิลรอตรวจ / ค้างชำระ',
    value: `${unpaidCount.value} บิล`,
    caption: `รอตรวจสลิป ${pendingProofCount.value} · เกินกำหนด ${overdueCount.value}`,
  },
  {
    label: 'รายจ่ายรออนุมัติ',
    value: `${expenses.value.filter(item => item.status === 'SUBMITTED').length} รายการ`,
    caption: `รายจ่ายทั้งหมด ${expenses.value.length} รายการ`,
  },
])

// งานค้างที่เจ้าของ/ผู้ดูแลต้องติดตามจริงจาก State ของแต่ละหน้า
const pendingTasks = computed(() => [
  { label: 'สลิปโอนรอตรวจ', count: pendingProofCount.value, to: '/staff/billing' },
  { label: 'รายจ่ายรออนุมัติ', count: expenses.value.filter(item => item.status === 'SUBMITTED').length, to: '/staff/expenses' },
  { label: 'การจองเลยวันนัดเข้าพัก', count: activeBookings.value.filter(item => item.moveInDate < today).length, to: '/staff/bookings', urgent: true },
])

// จัดกลุ่มห้องพักตามชั้น เพื่อส่งให้คอมโพเนนต์ผังห้องพักตามชั้น
const roomsByFloor = computed(() => {
  const grouped = new Map<string, typeof rooms.value>()
  for (const room of rooms.value) {
    const floor = room.floor.trim() || 'ไม่ระบุชั้น'
    const list = grouped.get(floor) ?? []
    list.push(room)
    grouped.set(floor, list)
  }
  return Array.from(grouped, ([floor, items]) => ({ floor, items }))
    .sort((a, b) => a.floor.localeCompare(b.floor, 'th', { numeric: true }))
})

const latestBills = computed(() => {
  const keyword = billSearch.value.trim().toLowerCase()
  return [...activeBills.value]
    .reverse()
    .filter(bill => !keyword || bill.roomNumber.toLowerCase().includes(keyword) || bill.tenantName.toLowerCase().includes(keyword))
    .slice(0, 6)
})

function billStatus(bill: typeof activeBills.value[number]) {
  if (bill.payment) return { label: 'ชำระแล้ว', tone: 'paid' }
  if (bill.proof) return { label: 'รอตรวจสลิป', tone: 'pending' }
  if (bill.dueDate < today) return { label: 'เกินกำหนด', tone: 'overdue' }
  return { label: 'รอชำระ', tone: 'unpaid' }
}
</script>

<template>
  <!-- ซ่อนข้อมูลภาพรวมทั้งหอเมื่อเป็นผู้เช่าหรือยังไม่ล็อกอิน (ตามกฎ UI-01) -->
  <div v-if="currentUser && currentUser.role !== 'TENANT'" class="dashboard-page">
    <header class="page-header">
      <div>
        <h1>ภาพรวมหอพัก</h1>
        <p class="page-date">{{ today }} · ข้อมูลตัวอย่างระหว่างใช้งาน</p>
      </div>
      <NuxtLink to="/staff/billing" class="primary-btn">
        <i class="fi fi-rr-plus" aria-hidden="true" />
        <span>ออกบิลรอบเดือนนี้</span>
      </NuxtLink>
    </header>

    <section class="kpi-grid" aria-label="ตัวเลขสรุปสำคัญ">
      <article v-for="card in kpiCards" :key="card.label" class="kpi-card">
        <p class="kpi-label">{{ card.label }}</p>
        <p class="kpi-value">{{ card.value }}</p>
        <p class="kpi-caption">{{ card.caption }}</p>
      </article>
    </section>

    <div class="dashboard-grid">
      <DashboardFloorGrid :rooms-by-floor="roomsByFloor" :status-labels="statusLabels" />
      <DashboardPendingTasks :tasks="pendingTasks" />
    </div>

    <section class="table-panel" aria-labelledby="latest-bills-heading">
      <div class="table-toolbar">
        <div class="toolbar-title">
          <h2 id="latest-bills-heading">รายการบิลรอบล่าสุด</h2>
          <span class="toolbar-count">{{ latestBills.length }}</span>
        </div>
        <div class="toolbar-actions">
          <div class="search-box">
            <i class="fi fi-rr-search search-icon" aria-hidden="true" />
            <input
              v-model="billSearch"
              type="search"
              class="search-input"
              placeholder="ค้นหาเลขห้องหรือผู้เช่า..."
              aria-label="ค้นหารายการบิล"
            >
          </div>
          <NuxtLink to="/staff/billing" class="outline-btn">ดูบิลทั้งหมด</NuxtLink>
        </div>
      </div>

      <p v-if="!latestBills.length" class="empty-table">
        ยังไม่มีรายการบิลในรอบนี้ กด “+ ออกบิลรอบเดือนนี้” เพื่อเริ่มออกบิล
      </p>
      <div v-else class="table-wrap">
        <table aria-labelledby="latest-bills-heading">
          <thead>
            <tr>
              <th scope="col">ห้อง</th>
              <th scope="col">ผู้เช่า</th>
              <th scope="col">รอบบิล</th>
              <th scope="col" class="num">ยอดรวม</th>
              <th scope="col">ครบกำหนด</th>
              <th scope="col">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="bill in latestBills" :key="bill.id">
              <th scope="row" class="num-left">ห้อง {{ bill.roomNumber }}</th>
              <td>{{ bill.tenantName }}</td>
              <td class="num-left">{{ bill.period }}</td>
              <td class="num">{{ money(bill.payment ? bill.payment.amountCents : bill.baseCents) }}</td>
              <td class="num-left">{{ bill.dueDate }}</td>
              <td>
                <span class="bill-pill" :data-tone="billStatus(bill).tone">{{ billStatus(bill).label }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dashboard-page { max-width: 72rem; display: grid; gap: 1.25rem; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.page-date { margin: .2rem 0 0; font-size: .86rem; color: var(--muted); }
.primary-btn { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.65rem; padding: .5rem 1rem; border-radius: .6rem; background: var(--cta); color: #ffffff; font-size: .88rem; font-weight: 600; text-decoration: none; transition: background-color .15s ease; }
.primary-btn:hover { background: var(--cta-hover); }

.kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
.kpi-card { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.15rem 1.25rem; display: grid; gap: .35rem; }
.kpi-label { margin: 0; font-size: .84rem; color: var(--muted); }
.kpi-value { margin: 0; font-size: 1.65rem; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.kpi-caption { margin: 0; font-size: .8rem; color: var(--muted); }

.dashboard-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(18rem, 1fr); gap: 1rem; align-items: start; }

.table-panel { overflow: hidden; background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; }
.table-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
.toolbar-title { display: flex; align-items: center; gap: .5rem; }
.toolbar-title h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.toolbar-count { padding: .1rem .5rem; border-radius: 999px; background: var(--divider); color: #525252; font-size: .78rem; font-weight: 600; font-variant-numeric: tabular-nums; }
.toolbar-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .55rem; }
.search-box { position: relative; display: flex; align-items: center; width: min(100%, 15rem); }
.search-icon { position: absolute; left: .7rem; font-size: .85rem; color: var(--muted); pointer-events: none; }
.search-input { min-height: 2.4rem; width: 100%; padding: .4rem .75rem .4rem 2.1rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; font-size: .86rem; }
.outline-btn { display: inline-flex; align-items: center; min-height: 2.4rem; padding: .4rem .8rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font-size: .85rem; font-weight: 500; text-decoration: none; }
.outline-btn:hover { background: var(--bg); }
.empty-table { margin: 0; padding: 1.75rem 1.25rem; text-align: center; color: var(--muted); font-size: .9rem; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 36rem; }
thead { background: var(--bg); }
th, td { padding: .75rem 1.25rem; border-bottom: 1px solid var(--divider); text-align: left; font-size: .88rem; }
tbody tr:last-child th,
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: var(--bg); }
.num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
.num-left { font-variant-numeric: tabular-nums; }

.bill-pill { display: inline-block; padding: .18rem .6rem; border-radius: 999px; font-size: .76rem; font-weight: 600; }
.bill-pill[data-tone='paid'] { background: var(--ok-bg); color: var(--ok-ink); }
.bill-pill[data-tone='pending'] { background: var(--warn-bg); color: var(--warn-ink); }
.bill-pill[data-tone='overdue'] { background: var(--danger-bg); color: var(--danger-ink); }
.bill-pill[data-tone='unpaid'] { background: var(--divider); color: #525252; }

@media (max-width: 1024px) {
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dashboard-grid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .kpi-grid { grid-template-columns: 1fr; }
}
</style>
