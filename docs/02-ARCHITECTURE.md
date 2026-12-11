# 02. Architecture, Design & Backend Schema

> **ระบบบริหารจัดการหอพัก (dorm-management-v2)**  
> แหล่งอ้างอิงหลักฝั่งเทคนิค: Tech Stack (TRD), Design Tokens (`brand.css`), และโครงสร้างฐานข้อมูล PostgreSQL (Phase 3–4)  
> ดูข้อกำหนดธุรกิจที่ [01-REQUIREMENTS.md](./01-REQUIREMENTS.md) และแผนงานที่ [03-PLAN.md](./03-PLAN.md)

---

## 1. Tech Stack & เป้าหมายเชิงเทคนิค (TRD)

### เป้าหมายหลัก
1. **Full-Stack ในโปรเจคเดียว:** ใช้ TypeScript ร่วมกันทั้งหน้าบ้าน (`app/`) และหลังบ้าน (`server/api/`)
2. **ความแม่นยำทางการเงิน 100%:** แปลงเงินทุกยอดเป็น **สตางค์ (จำนวนเต็ม)** และมิเตอร์เป็น **หนึ่งในร้อยหน่วย** ห้ามคำนวณเงินด้วยเลขทศนิยม (`float`)
3. **พร้อมย้ายจาก Prototype เป็น Production:** แยกชั้น state ไว้ใน `app/composables/` และสูตรคำนวณไว้ใน `app/utils/` เพื่อให้ Phase 3 สลับจาก `useState` ไปเรียก `server/api/` ได้โดยไม่ต้องรื้อหน้าจอ
4. **ความปลอดภัยฝั่ง Server (Phase 4):** ตรวจสิทธิ์ (RBAC), ตรวจไฟล์สลิป และป้องกันการบันทึกเงินซ้ำ (Idempotency / OCC) ที่ฝั่ง Server เสมอ

### Tech Stack ปัจจุบัน (Phase 2 — ยืนยันจากโค้ด)

| หมวด | เครื่องมือที่ใช้ | เวอร์ชัน | เหตุผลที่เลือก |
|---|---|---|---|
| Framework | **Nuxt 4** | `^4.7.0` | รวม File-based Routing (`app/pages/`), `useState`, SSR และ Nitro Server (`server/api/`) ในโปรเจคเดียว |
| UI Library | **Vue 3** | `^3.5.44` | เขียนแบบ `<script setup lang="ts">` แยก 1 หน้า 1 ไฟล์ SFC ชัดเจน |
| Routing | **Vue Router** | `^5.4.0` | จัดการเส้นทาง `/staff/*`, `/tenant/*` และ Middleware ([auth.global.ts](../app/middleware/auth.global.ts)) |
| Styling & Icons | **Vanilla CSS + Design Tokens + Flaticon UIcons** | CSS Variables | เบา โหลดไว คุมธีมจากศูนย์กลาง [brand.css](../app/assets/css/brand.css) |
| State (Phase 2) | **Nuxt `useState`** | Built-in | แชร์ข้อมูลตัวอย่างข้ามหน้า (รีเฟรชเริ่มใหม่) |
| Unit Testing | **Node Test Runner** | Node.js 24 | รัน `node --test tests/*.test.mjs` (ผ่าน 22/22 ข้อ) + `vue-tsc --noEmit` |

### Tech Stack ที่เตรียมต่อยอด (Phase 3–4)

| หมวด | ตัวเลือกที่เสนอ | สถานะ |
|---|---|---|
| Backend API & Database | **Nuxt Nitro (`server/api/`) + PostgreSQL** | ยืนยันตามแผน (1 หอต่อ 1 DB) |
| ORM / Query Builder | **Prisma** หรือ **Drizzle ORM** | `[ต้องถามเจ้าของ]` |
| Input Validation | **Zod** ตรวจ Request Body ทุกเส้นทาง | `[ต้องถามเจ้าของ]` |
| Authentication | Session Cookie (`httpOnly`, `SameSite=Lax`) + `scrypt`/`argon2` | `[ต้องถามเจ้าของ]` |
| File Storage (สลิป/รูปห้อง) | Local Disk (นอก `public/`) หรือ Cloudflare R2 / S3 | `[ต้องถามเจ้าของ]` |
| Hosting / Deployment | VPS (Docker + PostgreSQL) หรือ PaaS (Render/Railway) | `[ต้องถามเจ้าของ]` |

---

## 2. Design System & UI Guidelines (Design Brief)

- **ชื่อระบบคงที่:** **"ระบบบริหารจัดการหอพัก"** (ข้อความล้วน ไม่มีโลโก้รูป ตาม D20)
- **ทิศทางหน้าตา:** **Monochrome Neutral / Clean Operational Dashboard** เน้นอ่านตัวเลขเงินและสถานะห้องได้ไว ใช้สีสดเฉพาะป้ายสถานะ

### ชุดสีกลางจาก [brand.css](../app/assets/css/brand.css)

| Token | Hex Code | การใช้งาน |
|---|---|---|
| `--bg` / `--surface` | `#FAFAFA` / `#FFFFFF` | พื้นหลังหน้าเว็บ / พื้นหลังการ์ด ฟอร์ม และตาราง |
| `--border` / `--divider` | `#E5E5E5` / `#F5F5F5` | เส้นขอบและเส้นแบ่งแถว |
| `--primary` / `--ink` | `#171717` | ตัวหนังสือหลัก หัวข้อ ลิงก์ และเส้น Focus |
| `--cta` / `--cta-hover` | `#171717` → `#262626` | ปุ่มหลัก (Primary Action) |
| `--muted` | `#737373` | ข้อความรอง คำอธิบาย ชื่อไฟล์สลิป |
| `--ok-bg` / `--ok-ink` | `#DCFCE7` / `#15803D` | สำเร็จ / จ่ายแล้ว / ห้องว่าง |
| `--warn-bg` / `--warn-ink` | `#FEF3C7` / `#B45309` | เตือน / รอตรวจสลิป / รออนุมัติ / เลยวันนัด |
| `--danger-bg` / `--danger-ink` | `#FEE2E2` / `#B91C1C` | ผิดพลาด / ค้างชำระ / ปุ่มยืนยันยกเลิก |

### กฎ Typography, Responsive, A11y และเอกสารพิมพ์
- **ฟอนต์:** `system-ui, -apple-system, 'Segoe UI', sans-serif` (`line-height: 1.5`), คอลัมน์ตัวเลขเงินใช้ `font-variant-numeric: tabular-nums`
- **ไอคอน:** Flaticon UIcons Regular Rounded (`.fi` จัดกึ่งกลางแนวตั้งกับข้อความไทย)
- **Touch Target & Responsive:** ปุ่ม/ช่องกรอกสูงขั้นต่ำ `2.75rem`, ตารางครอบด้วย `.table-wrap { overflow-x: auto }`
- **A11y:** มี `:focus-visible` ชัดเจน, แจ้งเตือนใช้ `role="alert"` / `role="status"`
- **Print CSS:** ใบแจ้งหนี้/ใบเสร็จ (A5) และสัญญาเช่า (A4) ซ่อนแถบเมนูอัตโนมัติตอนพิมพ์

---

## 3. Backend Database Schema (PostgreSQL — Phase 3–4)

### หลักการข้อมูลที่ห้ามละเมิด
1. เงินทุกช่องเก็บเป็น `INTEGER` (สตางค์) และมิเตอร์เป็น `INTEGER` (หนึ่งในร้อยหน่วย)
2. **Snapshot Pattern:** `rentals` และ `bills` เก็บสำเนาค่าเช่า อัตราน้ำ/ไฟ ค่าปรับ และกฎ ณ เวลาบันทึก
3. **Append-Only Audit:** ห้ามลบประวัติการเงิน บิลค้างที่แก้ต้องเปลี่ยนเป็น `CANCELLED` แล้วออกฉบับแทน (`replaced_bill_id`); รายจ่ายเก็บประวัติใน `expense_revisions`

### แผนผังความสัมพันธ์ (ER Diagram)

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

### ตารางหลัก (10 ตาราง)

| ตาราง | คอลัมน์สำคัญ | กฎสำคัญ (Constraints) |
|---|---|---|
| `dorm_profile` | `id`, `name`, `address`, `phone`, `payment_info`, `setup_completed_at` | ปิด `/setup` ทันทีเมื่อ `setup_completed_at IS NOT NULL` |
| `users` | `id`, `username` (UNIQUE), `password_hash`, `display_name`, `role` (`OWNER`\|`STAFF`\|`TENANT`), `is_active` | ห้ามเก็บรหัส Plaintext; บัญชีปิดล็อกอินไม่ได้ |
| `rooms` | `id`, `number` (UNIQUE), `floor`, `room_type`, `monthly_rent_cents`, `status` (`VACANT`\|`OCCUPIED`\|`MAINTENANCE`), `equipment_json` | `monthly_rent_cents > 0`; ห้ามแก้เป็น `VACANT` ถ้ามีสัญญา `ACTIVE` |
| `bookings` | `id`, `room_id`, `rental_id`, `room_number_snapshot`, `guest_name`, `move_in_date`, `deposit_cents`, `slip_file_key`, `status`, `cancelled_by`, `cancel_reason`, `refund_cents`, `refund_slip_key` | Partial UNIQUE กันจองห้องเดียวกันซ้ำตอน `status = 'ACTIVE'` |
| `rentals` | `id`, `room_id`, `booking_id`, `tenant_user_id`, `room_number_snapshot`, `tenant_name`, `tenant_phone`, `tenant_id_card`, `emergency_contact`, `start_date`, `end_date`, `min_months`, `monthly_rent_cents`, `deposit_required_cents`, `deposit_paid_cents`, `init_water_x100`, `init_electric_x100`, `status`, `return_date` | Partial UNIQUE: 1 ห้องมีสัญญา `ACTIVE` ได้ 1 ฉบับ |
| `bills` | `id`, `rental_id`, `bill_type` (`MONTHLY`\|`CHECKOUT_FINAL`), `billing_month`, `due_date`, `rent_cents`, `water_*`, `electric_*`, `late_fee_per_day_cents`, `frozen_late_fee_cents`, `status`, `replaced_bill_id`, `cancel_reason` | `water_curr_x100 >= water_prev_x100` และ `electric_curr_x100 >= electric_prev_x100` (D18) |
| `payments` | `id`, `bill_id`, `method` (`CASH`\|`TRANSFER`), `amount_cents`, `reference_no`, `slip_file_key`, `status`, `submitted_by`, `confirmed_by`, `paid_at` | บิล 1 ใบยืนยัน `CONFIRMED` ได้ครั้งเดียว |
| `checkout_records` | `id`, `rental_id`, `return_date`, `final_bill_id`, `damage_cents`, `deposit_forfeited_cents`, `deposit_applied_cents`, `refund_due_cents`, `refund_paid_at`, `refund_slip_key`, `confirmed_by` | ปล่อย `VACANT` ได้เมื่อหนี้ = 0 และคืนประกันจริงครบ (D19) |
| `expenses` | `id`, `category`, `description`, `expense_date`, `amount_cents`, `receipt_file_key`, `status` (`SUBMITTED`\|`APPROVED`\|`REJECTED`), `revision`, `created_by`, `reviewed_by`, `reviewed_at`, `review_note` | ตรวจ `revision` ทุกครั้ง (Optimistic Concurrency Control) |
| `expense_revisions` | `id`, `expense_id`, `revision`, `before_amount_cents`, `after_amount_cents`, `changed_by`, `changed_at` | ห้ามลบหรือแก้ทับ |

### สิทธิ์เข้าถึงข้อมูลระดับ API (Access Matrix)

| ข้อมูล / การกระทำ | `OWNER` | `STAFF` | `TENANT` |
|---|---|---|---|
| `rooms`, `bookings`, `rentals`, `checkout_records` | อ่าน / เขียน | อ่าน / เขียน | อ่านเฉพาะสัญญาของตนเอง |
| `bills`, `payments` | อ่าน / เขียน / ยืนยันเงิน | อ่าน / เขียน / ยืนยันเงิน | อ่านบิลของตน + ส่งสลิป (`PENDING_REVIEW`) เท่านั้น |
| `expenses` (สร้าง/แก้ตอน `SUBMITTED`) | อ่าน / เขียน | อ่าน / เขียน | `403 Forbidden` |
| `expenses` (อนุมัติ/ปฏิเสธ) | **อนุญาต** | **`403 Forbidden`** | `403 Forbidden` |
| `users` (บัญชีผู้เช่า / บัญชีผู้ดูแล) | จัดการได้ทั้งหมด | จัดการเฉพาะผู้เช่า (`403` สำหรับผู้ดูแล) | `403 Forbidden` |
| ไฟล์สลิป (`*_file_key`) | เสิร์ฟผ่าน API หลังตรวจสิทธิ์ | เสิร์ฟผ่าน API หลังตรวจสิทธิ์ | เสิร์ฟเฉพาะไฟล์ที่ผูกกับสัญญาตัวเอง |

---

## 4. จุดที่รอตัดสินใจก่อนเริ่ม Phase 3 (`[ต้องถามเจ้าของ]`)

- `[ต้องถามเจ้าของ]` Phase 3 เลือกใช้ **Prisma** หรือ **Drizzle ORM** และเก็บไฟล์สลิปบน **Local Disk** หรือ **Cloudflare R2 / S3**?
- `[ต้องถามเจ้าของ]` เลขบัตรประชาชนผู้เช่า (`tenant_id_card`) ใน DB จริง ต้องการ Encrypt at rest หรือ Mask บางหลักบนหน้าจอตาม PDPA ไหม?
- `[ต้องถามเจ้าของ]` ฟอนต์ภาษาไทยจะคง `system-ui` หรือเพิ่มฟอนต์ไทย (เช่น IBM Plex Sans Thai / Sarabun)?
- `[ต้องถามเจ้าของ]` งบประมาณและแพลตฟอร์ม Hosting สำหรับหอนำร่องใน Phase 6
