import { computed } from 'vue'
import { useState } from '#app'
import { useSharedRooms } from '~/composables/useRoomList'
import type { DemoSlip } from '~/utils/demoSlip'

// รูปแบบข้อมูลการจอง: ถ้าเพิ่มช่องใหม่ ให้แก้ type นี้ ฟอร์ม และ addBooking ใน bookings.vue ให้ตรงกัน
export interface Booking {
  id: number
  roomId: number
  rentalId: number | null
  roomNumber: string
  guestName: string
  moveInDate: string
  // จำนวนเงินจองที่ผู้ดูแลยืนยันว่าได้รับ เก็บเป็นสตางค์ติดกับรายการจอง
  bookingDepositCents: number
  depositSubmittedCents: number
  depositSlip: DemoSlip | null
  status: 'ACTIVE' | 'CANCELLED'
  cancellation: null | {
    cancelledBy: 'GUEST' | 'DORM'
    reason: string
    cancelledAt: string
    refundCents: number
    refundSlip: DemoSlip | null
  }
}

// รูปแบบข้อมูลที่ rentals.vue บันทึกและ rentals.vue แสดง ถ้าเพิ่มฟิลด์ให้แก้ทั้งฟอร์มและ addRental
export interface Rental {
  monthlyRent: number
  reservationDepositCents: number
  securityDepositCents: number
  securityBalanceCents: number
  depositRefundCents: number
  depositRefundSlip: DemoSlip | null
  securityPayments: { amountCents: number; evidenceRef: string; paidAt: string }[]
  minimumMonths: number
  id: number
  roomId: number
  status: 'ACTIVE' | 'CLOSED'
  returnDate: string | null
  roomNumber: string
  tenantName: string
  startDate: string
  tenantPhone: string
  tenantIdCard: string
  emergencyContact: string
  initialWaterMeter: number
  initialElectricityMeter: number
}

// useState แชร์รายการตามชื่อ key ระหว่างหน้าใน Nuxt เมื่อเปลี่ยนหน้าด้วย NuxtLink
// รีเฟรชจะเริ่มใหม่ ยังไม่มี API หรือฐานข้อมูล หากข้อมูลหายให้เช็กว่ามีการโหลดหน้าใหม่หรือไม่
export function useDormDemo() {
  // รับห้องชุดเดียวกับ /room; เพิ่มห้องผ่านหน้า /room หรือแก้ข้อมูลตั้งต้นที่ useSharedRooms
  const rooms = useSharedRooms()
  const bookings = useState<Booking[]>('demo-bookings', () => [])
  const rentals = useState<Rental[]>('demo-rentals', () => [])
  // เติมค่าเริ่มต้นให้รายการที่ค้างในหน่วยความจำระหว่างอัปเดตหน้า dev
  for (const booking of bookings.value) {
    booking.status ??= 'ACTIVE'
    booking.depositSubmittedCents ??= booking.bookingDepositCents ?? 0
    booking.depositSlip ??= null
    booking.cancellation ??= null
  }
  for (const rental of rentals.value) {
    rental.depositRefundSlip ??= null
    rental.securityPayments ??= []
  }
  const activeBookings = computed(() => bookings.value.filter(booking => booking.status === 'ACTIVE' && booking.rentalId === null))
  const activeRentals = computed(() => rentals.value.filter(rental => rental.status === 'ACTIVE'))
  const closedRentals = computed(() => rentals.value.filter(rental => rental.status === 'CLOSED'))

  // computed คำนวณใหม่ตามรายการ/สถานะห้องที่เปลี่ยน แล้ว map ดึงเฉพาะเลขห้อง
  // เปลี่ยนเงื่อนไขห้องที่อนุญาตตรง filter นี้; OCCUPIED และ MAINTENANCE จะไม่อยู่ในตัวเลือก
  // ใน TS อ่านด้วย demoRooms.value; ห้ามกลับไปสร้าง array เลขห้องแยกในหน้าจอง
  const demoRooms = computed(() =>
    rooms.value
      .filter(room => room.status === 'VACANT')
      .map(room => room.number),
  )

  // ห้องที่พร้อมจองหรือทำสัญญาโดยตรง: ต้องว่างและไม่มีทั้งการจองหรือสัญญาที่ใช้งานอยู่ (DRY ใช้ร่วมกันระหว่าง /bookings และ /rentals)
  const availableRooms = computed(() =>
    demoRooms.value.filter(roomNumber =>
      !activeBookings.value.some(booking => booking.roomNumber === roomNumber)
      && !activeRentals.value.some(rental => rental.roomNumber === roomNumber),
    ),
  )

  // ส่งห้องร่วมให้หน้าสัญญาอัปเดตสถานะหลังบันทึกสำเร็จ
  return { rooms, bookings, rentals, activeBookings, activeRentals, closedRentals, demoRooms, availableRooms }
}
