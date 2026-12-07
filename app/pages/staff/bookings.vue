<!-- หน้า /bookings รวม TypeScript, HTML และ CSS; ข้อมูลร่วมมาจาก useDormDemo.ts -->
<script setup lang="ts">
// ตัวแปรและฟังก์ชันใน <script setup> ใช้ใน template ด้านล่างได้โดยตรง
import { computed, ref } from 'vue'
import { useDormDemo, type Booking } from '~/composables/useDormDemo'
import { money, scaledValue, thaiToday } from '~/utils/demoBilling'
import { readDemoSlip, type DemoSlip } from '~/utils/demoSlip'

// Booking รับ type จาก useDormDemo.ts ส่วนเลขห้องมาจาก useSharedRooms
// ถ้าต้องการเพิ่มห้อง ให้เพิ่มที่หน้า /room แล้วเลือกสถานะว่าง

// ค่าเริ่มต้นของ v-model ใน bookings.vue เรียกอีกครั้งเพื่อเคลียร์ฟอร์มหลังบันทึก
function emptyForm(): Pick<Booking, 'roomNumber' | 'guestName' | 'moveInDate'> {
  return {
    roomNumber: '',
    guestName: '',
    moveInDate: '',
  }
}
// รายการที่บันทึกแล้วใช้ร่วมกัน ส่วน form เป็นค่าระหว่างกรอกของหน้าจองเท่านั้น
const { rooms, bookings, activeBookings, closedRentals, availableRooms } = useDormDemo()
const form = ref(emptyForm())
const errorMessage = ref('')
const bookingDepositAmount = ref('')
const bookingDepositSlip = ref<DemoSlip | null>(null)
const depositReceivedConfirmed = ref(false)
const cancellationError = ref('')
const cancellationBookingId = ref<number | null>(null)
const cancellationBy = ref<'GUEST' | 'DORM'>('GUEST')
const cancellationReason = ref('')
const refundSlip = ref<DemoSlip | null>(null)
const today = thaiToday()
const overdueBookings = computed(() => activeBookings.value.filter(booking => booking.moveInDate < today))

async function attachBookingDepositSlip(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    bookingDepositSlip.value = await readDemoSlip(file)
    errorMessage.value = ''
  } catch (error) {
    errorMessage.value = (error as Error).message
    bookingDepositSlip.value = null
    input.value = ''
  }
}

// เรียกจาก @submit.prevent ใน bookings.vue: อ่านฟอร์ม -> ตรวจ -> push -> ล้างฟอร์ม
// ถ้ากดแล้วเงียบ ให้เช็ก required ใน HTML ก่อน แล้วดู errorMessage และเงื่อนไข return
function addBooking() {
  errorMessage.value = ''
  const { roomNumber, moveInDate } = form.value
  const guestName = form.value.guestName.trim()

  // ถ้าจะเพิ่มเงื่อนไขชื่อหรือวันที่ ให้ตรวจตรงนี้ก่อน push; อยากเปลี่ยนข้อความแจ้งเตือนให้แก้ใน if
  if (!guestName || !moveInDate) {
    errorMessage.value = 'กรุณากรอกชื่อผู้จองและวันที่เข้าพัก'
    return
  }
  const room = rooms.value.find(item => item.number === roomNumber)
  if (!room || !availableRooms.value.includes(roomNumber)) {
    errorMessage.value = 'กรุณาเลือกห้องที่ยังว่าง'
    return
  }
  if (closedRentals.value.some(rental =>
    rental.roomId === room.id && rental.returnDate && moveInDate <= rental.returnDate,
  )) {
    errorMessage.value = 'วันเข้าอยู่ต้องเป็นวันถัดจากวันคืนห้องของผู้เช่าคนก่อน'
    return
  }

  // ยอดที่กรอกคือยอดเต็มที่ตกลงสำหรับรายการนี้ ต้องรับเงินจริงครบและมีหลักฐานก่อนจอง
  let bookingDepositCents: number
  try {
    bookingDepositCents = scaledValue(bookingDepositAmount.value, 'เงินจอง')
    if (bookingDepositCents <= 0) throw new Error('เงินจองต้องมากกว่า 0 บาท')
  } catch (error) {
    errorMessage.value = (error as Error).message
    return
  }
  if (!bookingDepositSlip.value || !depositReceivedConfirmed.value) {
    errorMessage.value = 'แนบหลักฐานและยืนยันว่าได้รับเงินจองครบแล้วก่อนบันทึก'
    return
  }

  // เปลี่ยนข้อมูลที่บันทึกตรงนี้ ถ้าเพิ่มฟิลด์ต้องเพิ่มใน Booking และ emptyForm ด้วย
  bookings.value.push({
    id: Math.max(0, ...bookings.value.map(booking => booking.id)) + 1,
    roomId: room.id,
    rentalId: null,
    roomNumber,
    guestName,
    moveInDate,
    bookingDepositCents,
    depositSubmittedCents: bookingDepositCents,
    depositSlip: bookingDepositSlip.value,
    status: 'ACTIVE',
    cancellation: null,
  })
  form.value = emptyForm()
  bookingDepositAmount.value = ''
  bookingDepositSlip.value = null
  depositReceivedConfirmed.value = false
}

async function attachRefundSlip(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    refundSlip.value = await readDemoSlip(file)
    cancellationError.value = ''
  } catch (error) {
    cancellationError.value = (error as Error).message
    input.value = ''
  }
}

function cancelBooking(booking: Booking) {
  cancellationError.value = ''
  const reason = cancellationReason.value.trim()
  if (!reason) {
    cancellationError.value = 'กรุณาระบุเหตุผลการยกเลิก'
    return
  }
  const refundCents = cancellationBy.value === 'DORM' ? booking.bookingDepositCents : 0
  if (cancellationBy.value === 'DORM' && refundCents > 0 && !refundSlip.value) {
    cancellationError.value = 'หอยกเลิกต้องแนบหลักฐานคืนเงินเต็มจำนวนที่รับไว้'
    return
  }
  booking.status = 'CANCELLED'
  booking.cancellation = {
    cancelledBy: cancellationBy.value,
    reason,
    cancelledAt: new Date().toISOString(),
    refundCents,
    refundSlip: cancellationBy.value === 'DORM' ? refundSlip.value : null,
  }
  cancellationBookingId.value = null
  cancellationReason.value = ''
  refundSlip.value = null
}

// script setup เปิดให้ template ใช้ตัวแปรและฟังก์ชันด้านบนได้โดยตรง
</script>

<template>
  <div class="booking-page">
    <header class="page-header">
      <div>
        <h1>การจองห้องพัก</h1>
        <p class="subtitle">บันทึกการจองห้องว่างพร้อมหลักฐานรับเงินจองเต็มยอด</p>
      </div>
      <p class="count-pill">ห้องว่างพร้อมจอง {{ availableRooms.length }} ห้อง</p>
    </header>

       <section class="panel" aria-labelledby="booking-form-title">
      <h2 id="booking-form-title">เพิ่มรายการจองใหม่</h2>
              <form @submit.prevent="addBooking">
        <div class="fields">
          <label class="field">
            <span>ห้องว่าง</span>
            <select v-model="form.roomNumber" required>
              <option value="" disabled>เลือกห้อง</option>
              <option v-for="roomNumber in availableRooms" :key="roomNumber" :value="roomNumber">
                ห้อง {{ roomNumber }}
              </option>
            </select>
          </label>
          <label class="field">
            <span>ชื่อผู้จอง</span>
            <input v-model="form.guestName" placeholder="เช่น นายสมชาย ใจดี" required>
          </label>
          <label class="field">
            <span>วันที่เข้าพัก</span>
            <input v-model="form.moveInDate" type="date" required>
          </label>
          <label class="field">
            <span>เงินจองที่รับครบแล้ว (บาท)</span>
            <input v-model="bookingDepositAmount" type="number" min="0.01" step="0.01" placeholder="เช่น 1000" required>
          </label>
          <label class="field field-wide">
            <span>หลักฐานรับเงินจอง (สลิป)</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" required @change="attachBookingDepositSlip">
            <span v-if="bookingDepositSlip" class="slip-ok">แนบหลักฐานแล้ว: {{ bookingDepositSlip.name }}</span>
          </label>
        </div>

        <label class="confirm-box">
          <input v-model="depositReceivedConfirmed" type="checkbox" required>
          <span>ยืนยันว่าได้รับเงินจองเต็มยอดแล้ว</span>
        </label>

        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <p v-if="!availableRooms.length" class="alert-box warn">ห้องตัวอย่างถูกจองครบแล้ว</p>

        <div class="actions">
          <button type="submit" class="primary-btn" :disabled="!availableRooms.length">
            <i class="fi fi-rr-plus" aria-hidden="true" />
            <span>เพิ่มการจอง</span>
          </button>
        </div>
      </form>
    </section>
        <section class="table-panel" aria-labelledby="booking-list-title">
      <div class="table-toolbar">
        <div class="toolbar-title">
          <h2 id="booking-list-title">รายการจอง</h2>
          <span class="toolbar-count">{{ bookings.length }}</span>
        </div>
      </div>

      <p v-if="overdueBookings.length" role="status" class="alert-box warn overdue-banner">
        มี {{ overdueBookings.length }} รายการเลยวันนัดเข้าอยู่ ให้ผู้ดูแลตรวจและยกเลิกเอง รายการยังจองห้องอยู่จนกว่าจะยืนยันยกเลิก
      </p>

      <p v-if="!bookings.length" class="empty-table">ยังไม่มีรายการจองในระบบ</p>

      <div v-else class="table-wrap">
        <table aria-labelledby="booking-list-title">
          <thead>
            <tr>
              <th scope="col">ห้อง</th>
              <th scope="col">ผู้จอง</th>
              <th scope="col">วันเข้าพัก</th>
              <th scope="col" class="num">เงินจอง</th>
              <th scope="col">หลักฐาน / สถานะ</th>
              <th scope="col" class="col-action">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="booking in bookings" :key="booking.id">
              <th scope="row" class="num-left">ห้อง {{ booking.roomNumber }}</th>
              <td>
                <span class="guest-name">{{ booking.guestName }}</span>
                <span v-if="booking.rentalId !== null" class="status-pill" data-tone="muted">ทำสัญญาแล้ว</span>
              </td>
              <td class="num-left">
                {{ booking.moveInDate }}
                <span v-if="booking.moveInDate < today && booking.status === 'ACTIVE'" class="status-pill" data-tone="overdue">เลยวันนัด</span>
              </td>
              <td class="num">{{ money(booking.bookingDepositCents) }}</td>
              <td>
                <span class="slip-name">{{ booking.depositSlip?.name ?? 'ไม่มีสลิป' }}</span>
                <span
                  class="status-pill"
                  :data-tone="booking.status === 'CANCELLED' ? 'muted' : 'active'"
                >
                  {{ booking.status === 'CANCELLED' ? 'ยกเลิกแล้ว' : 'รับเงินจองครบแล้ว' }}
                </span>
              </td>
              <td class="col-action">
                <button
                  v-if="booking.status === 'ACTIVE' && booking.rentalId === null"
                  type="button"
                  class="row-btn"
                  @click="cancellationBookingId = booking.id; cancellationBy = 'GUEST'; cancellationError = ''"
                >
                  ยกเลิก
                </button>
                <p v-if="booking.status === 'CANCELLED'" class="cancel-summary">
                  ยกเลิกโดย{{ booking.cancellation?.cancelledBy === 'GUEST' ? 'ผู้จอง' : 'หอ' }}
                  · คืน {{ money(booking.cancellation?.refundCents ?? 0) }}
                  · {{ booking.cancellation?.reason }}
                </p>
                <form v-if="cancellationBookingId === booking.id" class="cancel-box" @submit.prevent="cancelBooking(booking)">
                  <label class="field">
                    <span>ผู้ยกเลิก</span>
                    <select v-model="cancellationBy">
                      <option value="GUEST">ผู้จอง (ไม่คืนเงินจอง)</option>
                      <option value="DORM">หอ (คืนเต็มจำนวน)</option>
                    </select>
                  </label>
                  <label class="field">
                    <span>เหตุผลการยกเลิก</span>
                    <input v-model="cancellationReason" placeholder="ระบุเหตุผล" required>
                  </label>
                  <label v-if="cancellationBy === 'DORM' && booking.bookingDepositCents > 0" class="field">
                    <span>หลักฐานคืนเงินเต็มจำนวน</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" @change="attachRefundSlip">
                  </label>
                  <p v-if="refundSlip" class="slip-ok">แนบแล้ว: {{ refundSlip.name }}</p>
                  <p v-if="cancellationError" role="alert" class="alert-box error">{{ cancellationError }}</p>
                  <div class="cancel-actions">
                    <button type="submit" class="danger-btn">ยืนยันยกเลิก</button>
                    <button type="button" class="secondary-btn" @click="cancellationBookingId = null">ปิด</button>
                  </div>
                </form>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* CSS ชุดนี้ใช้กับ template ของหน้านี้ผ่าน <style scoped> */
/* เปลี่ยนความกว้าง/ระยะขอบตรงนี้ ถ้า CSS ไม่ทำงานให้เช็กชื่อคลาสใน template */
.booking-page { max-width: 72rem; display: grid; gap: 1.25rem; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: #525252; font-variant-numeric: tabular-nums; }

.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }

.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .85rem; }
.field { display: grid; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field-wide { grid-column: span 2; }
.field input,
.field select { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }
.slip-ok { margin: .15rem 0 0; font-size: .82rem; font-weight: 500; color: var(--ok-ink); }

.confirm-box { display: flex; align-items: center; gap: .6rem; margin-top: 1rem; padding: .75rem .9rem; border: 1px solid var(--border); border-radius: .65rem; background: var(--bg); font-size: .9rem; font-weight: 500; cursor: pointer; }
.confirm-box input { width: 1.1rem; height: 1.1rem; accent-color: var(--primary); cursor: pointer; }

.alert-box { margin: .85rem 0 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.alert-box.warn { background: var(--warn-bg); color: var(--warn-ink); }
.overdue-banner { margin: 1rem 1.25rem 0; }

.actions,
.cancel-actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
.primary-btn,
.secondary-btn,
.danger-btn,
.row-btn { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .6rem; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease, opacity .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover:not(:disabled) { background: var(--cta-hover); }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
.danger-btn { border: 0; background: var(--danger-ink); color: #ffffff; }
.danger-btn:hover { opacity: .9; }

.table-panel { overflow: hidden; background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; }
.table-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
.toolbar-title { display: flex; align-items: center; gap: .5rem; }
.toolbar-title h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.toolbar-count { padding: .1rem .55rem; border-radius: 999px; background: var(--divider); color: #525252; font-size: .78rem; font-weight: 600; font-variant-numeric: tabular-nums; }
.empty-table { margin: 0; padding: 1.75rem 1.25rem; text-align: center; color: var(--muted); font-size: .9rem; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; min-width: 44rem; }
thead { background: var(--bg); }
th, td { padding: .8rem 1rem; border-bottom: 1px solid var(--divider); text-align: left; vertical-align: top; font-size: .88rem; }
tbody tr:last-child th,
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: var(--bg); }
.num { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.num-left { font-variant-numeric: tabular-nums; white-space: nowrap; }
.guest-name,
.slip-name { display: block; margin-bottom: .25rem; }
.slip-name { font-size: .82rem; color: var(--muted); }
.col-action { min-width: 11rem; }

.status-pill { display: inline-block; padding: .16rem .55rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='active'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='overdue'] { background: var(--danger-bg); color: var(--danger-ink); }
.status-pill[data-tone='muted'] { background: var(--divider); color: #525252; }

.row-btn { min-height: 2.35rem; padding: .35rem .8rem; border: 1px solid var(--border); background: var(--surface); color: var(--ink); font-size: .84rem; }
.row-btn:hover { background: var(--bg); border-color: var(--ink); }
.cancel-summary { margin: 0; font-size: .82rem; color: var(--muted); line-height: 1.45; }
.cancel-box { margin-top: .65rem; padding: .9rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--bg); display: grid; gap: .65rem; }

@media (max-width: 720px) {
  .field-wide { grid-column: auto; }
}
</style>
