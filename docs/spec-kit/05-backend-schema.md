# 5. Backend Schema Document (PostgreSQL — Phase 3–4)

> **ระบบบริหารจัดการหอพัก (dorm-management-v2)**  
> ออกแบบโครงสร้างฐานข้อมูลและกฎสิทธิ์การเข้าถึงสำหรับย้ายจาก `useState` (Phase 2) ไปสู่ **PostgreSQL + Nuxt `server/api/`** (Phase 3–4)

---

## 1. หลักการออกแบบข้อมูลที่ห้ามละเมิด

1. **เงินทุกช่องเก็บเป็น `INTEGER` (สตางค์)** เช่น `3,520.50 บาท` = `352050` เพื่อไม่ให้เกิดความคลาดเคลื่อนจากเลขทศนิยม
2. **เลขมิเตอร์เก็บเป็น `INTEGER` (หนึ่งในร้อยหน่วย)** เพื่อรองรับทศนิยม 2 ตำแหน่งอย่างแม่นยำ
3. **Snapshot Pattern:** สัญญา (`rentals`) และบิล (`bills`) ต้องเก็บสำเนาค่าเช่า อัตราน้ำ/ไฟ ค่าปรับ และกฎ ณ เวลาบันทึกไว้ในแถวของตนเอง เพื่อไม่ให้การเปลี่ยนราคาในอนาคตไปเปลี่ยนเอกสารเก่า
4. **ห้ามลบประวัติการเงิน (Append-Only Audit):** บิลค้างที่แก้ไขต้องเปลี่ยนสถานะเป็น `CANCELLED` แล้วออกแถวใหม่ที่อ้างอิง `replaced_bill_id`; รายจ่ายที่แก้เก็บประวัติใน `expense_revisions`

---

## 2. แผนผังความสัมพันธ์ข้อมูล (ER Diagram)

```mermaid
erDiagram
    users ||--o{ rentals : "tenant_user_id"
    rooms ||--o{ bookings : "room_id"
    rooms ||--o{ rentals : "room_id"
    bookings ||--o| rentals : "rental_id"
    rentals ||--o{ bills : "rental_id"
    bills ||--o{ payments : "bill_id"
    rentals ||--o| checkout_records : "rental_id"
    users ||--o{ expenses : "created_by / reviewed_by"
    expenses ||--o{ expense_revisions : "expense_id"
```

---

## 3. รายละเอียดตารางหลัก (Tables)

| ตาราง | หน้าที่ | คอลัมน์สำคัญ | กฎสำคัญ (Constraints) |
|---|---|---|---|
| `dorm_profile` | ข้อมูลหอพัก (1 แถวต่อ 1 เว็บ) | `id`, `name`, `address`, `phone`, `payment_info`, `setup_completed_at` | ปิด `/setup` ทันทีเมื่อ `setup_completed_at IS NOT NULL` |
| `users` | บัญชีผู้ใช้ 3 บทบาท | `id`, `username` (UNIQUE), `password_hash`, `display_name`, `role` (`OWNER`\|`STAFF`\|`TENANT`), `is_active`, `created_at` | ห้ามเก็บรหัสผ่านแบบ Plaintext; บัญชีปิด (`is_active=false`) ล็อกอินไม่ได้ |
| `rooms` | ข้อมูลห้องพัก | `id`, `number` (UNIQUE), `floor`, `room_type`, `monthly_rent_cents`, `status` (`VACANT`\|`OCCUPIED`\|`MAINTENANCE`), `equipment_json` | `monthly_rent_cents > 0`; ห้ามแก้เป็น `VACANT` ถ้ามีสัญญา `ACTIVE` |
| `bookings` | การจองห้อง | `id`, `room_id`, `rental_id`, `room_number_snapshot`, `guest_name`, `move_in_date`, `deposit_cents`, `slip_file_key`, `status` (`ACTIVE`\|`CONVERTED`\|`CANCELLED`), `cancelled_by`, `cancel_reason`, `refund_cents`, `refund_slip_key` | Partial UNIQUE กันจองห้องเดียวกันซ้ำตอน `status = 'ACTIVE'` |
| `rentals` | สัญญาเช่า | `id`, `room_id`, `booking_id`, `tenant_user_id`, `room_number_snapshot`, `tenant_name`, `tenant_phone`, `tenant_id_card`, `emergency_contact`, `start_date`, `end_date`, `min_months`, `monthly_rent_cents`, `deposit_required_cents`, `deposit_paid_cents`, `init_water_x100`, `init_electric_x100`, `status` (`ACTIVE`\|`CLOSED`), `return_date` | Partial UNIQUE: 1 ห้องมีสัญญา `ACTIVE` ได้แค่ 1 ฉบับ |
| `bills` | บิลรายเดือนและบิลคืนห้อง | `id`, `rental_id`, `bill_type` (`MONTHLY`\|`CHECKOUT_FINAL`), `billing_month`, `due_date`, `rent_cents`, `water_prev_x100`, `water_curr_x100`, `water_rate_cents`, `electric_prev_x100`, `electric_curr_x100`, `electric_rate_cents`, `late_fee_per_day_cents`, `frozen_late_fee_cents`, `status` (`UNPAID`\|`PENDING_REVIEW`\|`PAID`\|`CANCELLED`), `replaced_bill_id`, `cancel_reason` | `water_curr_x100 >= water_prev_x100` และ `electric_curr_x100 >= electric_prev_x100` (D18) |
| `payments` | การรับชำระและสลิป | `id`, `bill_id`, `method` (`CASH`\|`TRANSFER`), `amount_cents`, `reference_no`, `slip_file_key`, `status` (`PENDING_REVIEW`\|`CONFIRMED`\|`REJECTED`), `submitted_by`, `confirmed_by`, `paid_at` | บิล 1 ใบยืนยัน `CONFIRMED` ได้ครั้งเดียว (ป้องกันรับเงินซ้ำ) |
| `checkout_records` | บันทึกการคืนห้องและการคืนประกัน | `id`, `rental_id`, `return_date`, `final_bill_id`, `damage_cents`, `deposit_forfeited_cents`, `deposit_applied_cents`, `refund_due_cents`, `refund_paid_at`, `refund_slip_key`, `confirmed_by` | ห้องจะเปลี่ยนเป็น `VACANT` ได้เมื่อหนี้เป็น 0 และ (`refund_due_cents = 0` หรือ `refund_paid_at IS NOT NULL`) |
| `expenses` | รายจ่ายหอพัก | `id`, `category`, `description`, `expense_date`, `amount_cents`, `receipt_file_key`, `status` (`SUBMITTED`\|`APPROVED`\|`REJECTED`), `revision`, `created_by`, `reviewed_by`, `reviewed_at`, `review_note` | ตรวจ `revision` ทุกครั้งตอนแก้หรืออนุมัติ (Optimistic Concurrency Control) |
| `expense_revisions` | ประวัติการแก้ไขรายจ่าย | `id`, `expense_id`, `revision`, `before_amount_cents`, `after_amount_cents`, `changed_by`, `changed_at` | ห้ามลบหรือแก้ทับ |

---

## 4. กฎสิทธิ์การเข้าถึงข้อมูลระดับ API / Database (Access Matrix)

| ตาราง / ข้อมูล | `OWNER` | `STAFF` | `TENANT` |
|---|---|---|---|
| `rooms`, `bookings`, `rentals`, `checkout_records` | อ่าน / เขียน | อ่าน / เขียน | อ่านเฉพาะสัญญาที่ `tenant_user_id = ตัวเอง` |
| `bills`, `payments` | อ่าน / เขียน / ยืนยันเงิน | อ่าน / เขียน / ยืนยันเงิน | อ่านเฉพาะบิลของสัญญาตัวเอง + ส่งสลิป (`PENDING_REVIEW`) เท่านั้น |
| `expenses` (สร้าง/แก้ตอน `SUBMITTED`) | อ่าน / เขียน | อ่าน / เขียน | ไม่มีสิทธิ์ (`403`) |
| `expenses` (อนุมัติ/ปฏิเสธ) | **อนุญาต** | **ไม่อนุญาต (`403`)** | ไม่มีสิทธิ์ (`403`) |
| `users` (บัญชีผู้เช่า) | อ่าน / จัดการ | อ่าน / จัดการ | เปลี่ยนรหัสผ่านตนเองเท่านั้น |
| `users` (บัญชี `STAFF` / `OWNER`) | **อนุญาต** | **ไม่อนุญาต (`403`)** | ไม่มีสิทธิ์ (`403`) |
| ไฟล์สลิปและเอกสารส่วนตัว (`*_file_key`) | เสิร์ฟผ่าน API หลังตรวจสิทธิ์ | เสิร์ฟผ่าน API หลังตรวจสิทธิ์ | เสิร์ฟเฉพาะไฟล์ที่ผูกกับสัญญาตัวเอง |

---

## 5. จุดที่ `[ต้องถามเจ้าของ]`

- `[ต้องถามเจ้าของ]` **เลขบัตรประชาชนผู้เช่า (`tenant_id_card`)** ในฐานข้อมูลจริง ต้องการเข้ารหัส (Encrypt at rest) หรือเก็บแบบ Mask บางหลักเวลาแสดงผลหน้าจอเพื่อความปลอดภัยตาม PDPA หรือไม่?
- `[ต้องถามเจ้าของ]` **นโยบายเก็บไฟล์สลิปและข้อมูลย้อนหลัง** ต้องเก็บไว้นานกี่ปี และมีนโยบายสำรองฐานข้อมูล (Backup) รายวันหรือไม่?
- `[ต้องถามเจ้าของ]` เมื่อผู้ใช้เปลี่ยนรหัสผ่านที่ `/account` ต้องการให้ **เตะอุปกรณ์อื่นที่ล็อกอินค้างอยู่ออกทั้งหมด** (Revoke all sessions) หรือให้เฉพาะอุปกรณ์ปัจจุบันใช้ต่อได้?
