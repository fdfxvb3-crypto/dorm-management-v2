# 2. Technical Requirements Document (TRD)

> **ระบบบริหารจัดการหอพัก (dorm-management-v2)**  
> เอกสารนี้อธิบายเครื่องมือ เทคโนโลยี และเหตุผลเชิงวิศวกรรมของทั้ง **รุ่นต้นแบบ (Phase 2)** และ **รุ่นใช้งานจริง (Phase 3–4)**

---

## 1. ภาพรวมและเป้าหมายเชิงเทคนิค (Technical Goals)

1. **Full-Stack ในโปรเจคเดียว:** ใช้ภาษา TypeScript ร่วมกันทั้งหน้าบ้านและหลังบ้าน ลดความซับซ้อนในการดูแล
2. **ความแม่นยำทางการเงิน 100%:** ห้ามใช้เลขทศนิยม (`float`) คำนวณเงิน — แปลงเงินทุกยอดเป็น **สตางค์ (จำนวนเต็ม)** และมิเตอร์เป็น **หนึ่งในร้อยหน่วย**
3. **พร้อมย้ายจาก Prototype เป็น Production:** แยกชั้นข้อมูลไว้ใน `app/composables/` และสูตรคำนวณไว้ใน `app/utils/` เพื่อให้ Phase 3 สลับจาก `useState` ไปเรียก `server/api/` ได้โดยไม่ต้องรื้อหน้าจอ
4. **ความปลอดภัยฝั่ง Server (Phase 4):** ตรวจสิทธิ์ (RBAC), ตรวจความถูกต้องของไฟล์สลิป และป้องกันการบันทึกเงินซ้ำ (Idempotency / OCC) ที่ฝั่ง Server เสมอ ไม่พึ่งการซ่อนปุ่มฝั่งหน้าเว็บ

---

## 2. Tech Stack ปัจจุบัน (ยืนยันจากโค้ดในโปรเจค)

| หมวด | เครื่องมือที่ใช้ | เวอร์ชัน | เหตุผลที่เลือก |
|---|---|---|---|
| Framework | **Nuxt 4** | `^4.7.0` | รวม File-based Routing (`app/pages/`), `useState`, SSR และ Nitro Server (`server/api/`) ในโปรเจคเดียว |
| UI Library | **Vue 3** | `^3.5.44` | เขียนแบบ `<script setup lang="ts">` อ่านง่าย แยก 1 หน้า 1 ไฟล์ SFC ชัดเจน |
| Routing | **Vue Router** | `^5.4.0` | จัดการเส้นทางและ Route Middleware (`app/middleware/auth.global.ts`) |
| Language | **TypeScript** | ตาม Nuxt 4 | ช่วยดักชนิดข้อมูลผิดพลาด (เช่น เงินเป็นสตางค์, สถานะห้อง, บทบาท) ก่อนรันจริง |
| Styling & Icons | **Vanilla CSS + Design Tokens + Flaticon UIcons** | CSS Variables | เบา โหลดไว คุมสไตล์ Monochrome Neutral จากศูนย์กลาง `brand.css` / `base.css` |
| State (Phase 2) | **Nuxt `useState`** | Built-in | แชร์ข้อมูลตัวอย่างข้ามหน้าระหว่างเปลี่ยนหน้าด้วย `<NuxtLink>` (รีเฟรชเริ่มใหม่) |
| Unit Testing | **Node Test Runner** | Node.js 24 | รันเทสต์สูตรเงิน/บิล/รายจ่ายใน `tests/*.test.mjs` ได้ทันทีไม่ต้องลงไลบรารีหนักเพิ่ม |
| Package Manager | **npm** | `package-lock.json` | ตามมาตรฐานของโปรเจคเพื่อรักษาความคงที่ของ Dependency |

---

## 3. Tech Stack ที่เตรียมต่อยอดใน Phase 3–4 (Backend & Production)

| หมวด | ตัวเลือกที่เสนอ | สถานะ | หมายเหตุ |
|---|---|---|---|
| Backend API | **Nuxt Nitro (`server/api/`)** | ยืนยันตามแผน | อยู่ในโปรเจคเดิม ไม่ต้องตั้ง Backend แยก |
| Database | **PostgreSQL** | ยืนยันตามแผน | แยกฐานข้อมูลอิสระ 1 หอต่อ 1 DB; รองรับ Transaction และ Constraint การเงินได้ดี |
| ORM / Query Builder | Prisma หรือ Drizzle ORM | **`[ต้องถามเจ้าของ]`** | ข้อสมมติ: เลือก **Drizzle** (เบา Type-safe เร็ว) หรือ **Prisma** (เขียน Schema ง่าย อ่านง่ายตอนสอบ) |
| Input Validation | **Zod** | **`[ต้องถามเจ้าของ]`** | ข้อสมมติ: ใช้ตรวจ Request Body ที่ `server/api/` ทุกเส้นทาง |
| Authentication | Session Cookie (`httpOnly`, `SameSite=Lax`) + `scrypt`/`argon2` | **`[ต้องถามเจ้าของ]`** | ข้อสมมติ: ใช้ Cookie Session ฝั่ง Server เพื่อสั่ง Logout/ปิดบัญชีแล้วหมดสิทธิ์ทันที |
| File Storage (สลิป/รูปห้อง) | Local Disk (นอก `public/`) หรือ Object Storage (Cloudflare R2 / S3) | **`[ต้องถามเจ้าของ]`** | ห้ามเปิดเป็น Public URL ตรง ต้องเสิร์ฟผ่าน API ที่ตรวจสิทธิ์ก่อนทุกครั้ง |
| Hosting / Deployment | VPS (Docker + PostgreSQL) หรือ PaaS (Render/Railway) | **`[ต้องถามเจ้าของ]`** | ขึ้นกับงบประมาณและจำนวนหอที่จะติดตั้งจริงใน Phase 6 |

---

## 4. กฎวิศวกรรมที่บังคับใช้ (Engineering Constraints)

- **เวลาและวันที่:** คำนวณวันครบกำหนดและค่าปรับอิงตาม **เขตเวลาไทย (`Asia/Bangkok`, UTC+7)** เสมอ
- **การตรวจไฟล์รูปสลิป:** รับเฉพาะ `PNG`, `JPEG`, `WebP` ขนาดไม่เกิน **2 MiB** และตรวจ Magic Bytes หัวไฟล์ + ถอดรหัสภาพจริง ไม่เชื่อแค่นามสกุลไฟล์
- **การทดสอบก่อนส่งงาน:** ทุกสูตรคำนวณเงินต้องมี Unit Test ครอบคลุมกรณีตรวจรับ AC01–AC32 และต้องไม่เกิด TypeScript Error ใหม่

---

## 5. จุดที่ `[ต้องถามเจ้าของ]`

- `[ต้องถามเจ้าของ]` ใน Phase 3 ต้องการใช้ **Prisma** หรือ **Drizzle ORM** สำหรับเชื่อม PostgreSQL?
- `[ต้องถามเจ้าของ]` รูปสลิปและรูปอุปกรณ์ห้องตอนขึ้นระบบจริง จะเก็บใน **เครื่องเซิร์ฟเวอร์ (Local Disk)** หรือ **Cloud Storage (เช่น Cloudflare R2 / S3)**?
- `[ต้องถามเจ้าของ]` งบประมาณ Hosting รายเดือนต่อหอพักตั้งไว้ประมาณเท่าไหร่ เพื่อเลือกแพลตฟอร์มติดตั้งใน Phase 6?
- `[ต้องถามเจ้าของ]` ต้องการติดตั้ง `vue-tsc` และเพิ่มสคริปต์ `npm run test` / `npm run typecheck` ใน `package.json` ตอนนี้เลยไหม?
