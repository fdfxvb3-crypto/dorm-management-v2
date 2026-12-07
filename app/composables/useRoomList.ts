// import type ใช้ตรวจรูปแบบข้อมูล โดยไม่โหลดการทำงานของไฟล์นั้น
import type { Booking, Rental } from '~/composables/useDormDemo'
import { computed, ref } from 'vue'
import { useState } from '#app'

// ตัวเลือกประเภทห้องใน room.vue ถ้าเปลี่ยนชื่อให้ตรวจข้อมูลห้องตัวอย่างด้านล่างด้วย
// ถ้าจะเพิ่มประเภท เช่น ห้องรวม ให้เพิ่มใน array บรรทัดถัดไป แล้วตรวจข้อมูลห้องกับค่าเริ่มต้น form
const roomTypes = ['พัดลม', 'แอร์'] as const

// key ใช้กรองและบันทึกสถานะ ส่วนข้อความด้านขวาใช้แสดงใน select และตาราง
const roomStatuses = {
  // ถ้าจะเปลี่ยนคำที่แสดง ให้แก้ข้อความด้านขวา เก็บ key เดิมไว้เพื่อให้สถานะในข้อมูลยังตรงกัน
  VACANT: 'ว่าง',
  OCCUPIED: 'มีผู้เช่า',
  MAINTENANCE: 'ปรับปรุง',
} as const

type RoomType = typeof roomTypes[number]
type RoomStatus = keyof typeof roomStatuses

// ถ้าเพิ่มฟิลด์ห้อง ให้แก้ type นี้ emptyForm ข้อมูลตัวอย่าง และช่องกรอก/ตารางใน room.vue
interface Room {
  id: number
  number: string
  floor: string
  type: RoomType
  rent: number
  status: RoomStatus
  equipment: string[]
}

// ค่าเริ่มต้นเมื่อเพิ่มห้องใหม่หรือกดยกเลิกแก้ไข
function emptyForm() {
  return { number: '', floor: '', type: 'พัดลม' as RoomType, rent: '' as number | '', status: 'VACANT' as RoomStatus, equipmentText: '' }
}

// จุดแก้ข้อมูลห้องตั้งต้นของทุกหน้า: เปลี่ยน number/type/rent/status ในรายการด้านล่าง
// useState ใช้ key demo-rooms แชร์รายการระหว่าง NuxtLink; รีเฟรชแล้วเริ่มใหม่
// แก้ค่าเช่าห้อง 101 ที่ rent: 2500 และอย่าใช้ id ซ้ำเมื่อเพิ่มข้อมูลตั้งต้น
// Bookings and rentals reference room IDs and keep historical room-number snapshots.
// สถานะในรายการห้องยังเป็นค่าที่กรอกเอง ส่วนหน้าจองตรวจ bookings/rentals เพิ่มเติม
// ถ้าจะย้ายข้อมูลถาวร ให้เปลี่ยนจุดอ่าน/บันทึกเป็น API ตาม Phase ฐานข้อมูล
// ทุกหน้าที่เรียกฟังก์ชันนี้ จะได้รายการห้องชุดเดียวกัน
export function useSharedRooms() {
  const rooms = useState<Room[]>('demo-rooms', () => [
    { id: 1, number: '101', floor: '1', type: 'พัดลม', rent: 2500, status: 'VACANT', equipment: ['เตียง', 'ตู้เสื้อผ้า'] },
    { id: 2, number: '102', floor: '1', type: 'แอร์', rent: 3500, status: 'OCCUPIED', equipment: ['เตียง', 'ตู้เสื้อผ้า', 'เครื่องปรับอากาศ'] },
    { id: 3, number: '103', floor: '1', type: 'พัดลม', rent: 2800, status: 'MAINTENANCE', equipment: [] },
  ])
  // เติมฟิลด์ใหม่ให้ state เก่าที่ค้างอยู่ระหว่าง hot reload ไม่ทำให้หน้าแก้ห้องพัง
  for (const room of rooms.value) {
    room.floor ??= ''
    room.equipment ??= []
  }
  return rooms
}
export function useRoomList() {
  // ใช้รายการเดียวกับหน้าจองและสัญญา; ฟอร์มและตัวกรองด้านล่างยังเป็นของแต่ละหน้า
  // ถ้าเพิ่มห้องแล้วหน้าจองไม่เห็น ให้ตรวจ status ว่าเป็น VACANT และไม่มีจอง/สัญญาอยู่
  // ใช้ key เดียวกับ useDormDemo จึงอ่านรายการจองและสัญญาชุดเดียวกัน
  const bookings = useState<Booking[]>('demo-bookings', () => [])
  const rentals = useState<Rental[]>('demo-rentals', () => [])
  const rooms = useSharedRooms()
  const search = ref('')
  const statusFilter = ref<RoomStatus | ''>('')
  const form = ref(emptyForm())
  // null หมายถึงเพิ่มห้อง ค่า id หมายถึงแก้ไขห้องเดิม ใช้เปลี่ยนหัวฟอร์มและข้อความปุ่ม
  const editingId = ref<number | null>(null)
  const errorMessage = ref('')
  const successMessage = ref('')

  // ตารางแสดง visibleRooms ซึ่งผ่านทั้งคำค้นและสถานะ ไม่ใช่ rooms ทั้งหมด
  // ถ้าเพิ่มห้องแล้วไม่เห็น ให้ล้างช่องค้นหาและเลือกทุกสถานะก่อนตรวจ saveRoom
  const visibleRooms = computed(() => {
    const query = search.value.trim().toLowerCase()
    return rooms.value.filter(room =>
      room.number.toLowerCase().includes(query)
      && (!statusFilter.value || room.status === statusFilter.value),
    )
  })

  function resetForm() {
    form.value = emptyForm()
    editingId.value = null
    errorMessage.value = ''
    successMessage.value = ''
  }

  // คัดลอกค่าห้องเข้า form ก่อน เพื่อให้กดยกเลิกได้โดยรายการเดิมยังไม่ถูกแก้
  function editRoom(room: Room) {
    resetForm()
    editingId.value = room.id
    const { number, floor, type, rent, status, equipment } = room
    form.value = { number, floor, type, rent, status, equipmentText: equipment.join(', ') }
  }

  // @submit.prevent ใน room.vue เรียกฟังก์ชันนี้ หลัง required/min/step ของ HTML ผ่าน
  // ถ้าบันทึกไม่ได้ ให้ดู errorMessage และ return แต่ละเงื่อนไขก่อนถึงการเปลี่ยน rooms
  function saveRoom() {
    errorMessage.value = ''
    successMessage.value = ''
    const number = form.value.number.trim()
    const rent = Number(form.value.rent)

    if (!number) {
      errorMessage.value = 'กรุณากรอกเลขห้อง'
      return
    }
    // กันเลขห้องซ้ำโดยยกเว้น id ที่กำลังแก้ จึงบันทึกเลขห้องเดิมของตัวเองได้
    if (rooms.value.some(room => room.id !== editingId.value && room.number.toLowerCase() === number.toLowerCase())) {
      errorMessage.value = 'เลขห้องนี้มีอยู่แล้ว'
      return
    }
    // ถ้าจะปรับเงื่อนไขค่าเช่าให้แก้บรรทัดถัดไป พร้อมปรับ min/step ของ input ใน room.vue ให้สอดคล้อง
    if (!Number.isFinite(rent) || rent <= 0) {
      errorMessage.value = 'กรุณากรอกค่าเช่ามากกว่า 0 บาท'
      return
    }

  const existingRoom = rooms.value.find(room => room.id === editingId.value)

if (existingRoom) {
  const hasBooking = bookings.value.some(
    booking => booking.roomId === existingRoom.id && booking.rentalId === null,
  )

  const hasRental = rentals.value.some(
    rental => rental.roomId === existingRoom.id && rental.status === 'ACTIVE',
  )

  // Keep active room-number snapshots consistent; closed history keeps its original number.
  if (number !== existingRoom.number && (hasBooking || hasRental)) {
    errorMessage.value = 'ห้องนี้มีการจองหรือสัญญา จึงยังเปลี่ยนเลขห้องไม่ได้'
    return
  }

  // ห้องที่มีสัญญาต้องคงสถานะมีผู้เช่า จนกว่าจะผ่านขั้นตอนคืนห้อง
  if (hasRental && form.value.status !== 'OCCUPIED') {
    errorMessage.value = 'ห้องนี้มีสัญญาเช่า กรุณาดำเนินการคืนห้องก่อนเปลี่ยนสถานะ'
    return
  }
}

    const { equipmentText, ...roomFields } = form.value
    const equipment = equipmentText.split(',').map(item => item.trim()).filter(Boolean)
    const details = { ...roomFields, number, rent, equipment }
    // แก้ไขจะอัปเดต object เดิม ส่วนเพิ่มจะสร้าง id ใหม่แล้ว push เข้ารายการ
    if (existingRoom) {
      Object.assign(existingRoom, details)
    } else {
      const id = Math.max(0, ...rooms.value.map(room => room.id)) + 1
      rooms.value.push({ id, ...details })
    }

    resetForm()
    successMessage.value = existingRoom ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มห้องแล้ว'
  }

  // room.vue รับค่าชุดนี้ด้วยการ destructure ใน script setup ถ้าเพิ่มฟังก์ชันให้เพิ่มที่ return และฝั่งรับด้วย
  return {
    rooms, roomTypes, roomStatuses, search, statusFilter, visibleRooms,
    form, editingId, errorMessage, successMessage, resetForm, editRoom, saveRoom,
  }
}
