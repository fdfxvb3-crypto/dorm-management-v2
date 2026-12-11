# คู่มืออ่านและแก้โค้ด v2

ตรวจจากโค้ดและอัปเดตวันที่ 1 ธันวาคม 2569 (ปิด Phase 2 ต้นแบบครบทุกหน้า)

แผนและลำดับงานปัจจุบัน: [03-PLAN.md](03-PLAN.md); ข้อกำหนดธุรกิจ: [01-REQUIREMENTS.md](01-REQUIREMENTS.md); สถาปัตยกรรม/สี/DB: [02-ARCHITECTURE.md](02-ARCHITECTURE.md). เอกสารนี้อธิบายโค้ดที่มี ไม่ใช่แผนหลัก

## ภาพรวมโครงสร้างโค้ดปัจจุบัน (11 หน้าใน `app/pages/`)

โปรเจคแบ่งโค้ดเป็น 3 ชั้นเหมือนกันทุกฟีเจอร์:
- **`app/utils/*.ts`** — สูตรคำนวณล้วน (ไม่อ่าน `useState`, ทดสอบด้วย `node --test`): `demoBilling.ts`, `demoBillingDocument.ts`, `demoCheckout.ts`, `demoExpenses.ts`, `demoSlip.ts`
- **`app/composables/*.ts`** — ข้อมูลกลางและกฎธุรกิจ (`useState` แชร์ข้ามหน้าผ่าน `<NuxtLink>`): `useRoomList.ts`, `useDormDemo.ts`, `useDemoBilling.ts`, `useDemoCheckout.ts`, `useDemoExpenses.ts`, `useDemoAuth.ts`
- **`app/pages/*.vue`** — หน้าจอครบ 11 หน้า:
  1. `index.vue` (`/`) — Dashboard ภาพรวมห้องพัก, รายการรอดำเนินการ (`pendingTasks`) และเมนูแยกตามบทบาท (`OWNER` / `STAFF` / `TENANT`)
  2. `room.vue` (`/room`) — เพิ่ม/แก้ไข ค้นหา กรองห้องพัก (ชั้น, ประเภท, ค่าเช่า, สถานะ, อุปกรณ์)
  3. `bookings.vue` (`/bookings`) — จองห้องว่างพร้อมรับเงินจองเต็มและแนบสลิป, แจ้งเตือนจองเลยวันนัดด้วย `thaiToday()`, ยกเลิก/คืนเงินตาม `D08`
  4. `rentals.vue` (`/rentals`) — สร้างสัญญาจากจองหรือกรอกตรง, เก็บข้อมูลผู้เช่า (ชื่อ, เบอร์โทร, เลขบัตรประชาชน, ผู้ติดต่อฉุกเฉิน) + มิเตอร์น้ำ-ไฟเริ่มต้น, ห้ามรับเงินจองเกินประกัน (`D09`), พิมพ์สัญญาฉบับเต็ม 15 ข้อ (ไม่ใช้คีย์การ์ด)
  5. `billing.vue` (`/billing`) — ออกบิลรายเดือนครบกำหนดเดือนถัดไป (`D17`), ดึงมิเตอร์เริ่มต้นในบิลแรก, คิด Pro-rate แบบผลต่างวัน (`D07` เช่น `30 - 15 = 15`), ค่าปรับสูงสุด 30 วัน (`D04`), ยกเลิกบิลค้างเพื่อออกฉบับแทน (`D15`), ตรวจสลิป/รับเงินเต็มยอด และพิมพ์ใบแจ้งหนี้/ใบเสร็จ (`BillingDocument.vue`)
  6. `checkouts.vue` (`/checkouts`) — คืนห้องรวมบิลค้าง/ค่าน้ำไฟสุดท้าย/ค่าเสียหาย, หักประกันตาม `D11` (ออกก่อนขั้นต่ำริบ 100%), บิลคืนห้อง (`CHECKOUT_FINAL`) ครบกำหนดวันคืนห้อง และปล่อยห้องเมื่อเคลียร์หนี้และคืนประกันครบ (`D19`)
  7. `expenses.vue` (`/expenses`) — บันทึก แก้ไข แนบหลักฐาน เก็บประวัติ Revision และ**ส่วนอนุมัติรายจ่ายเฉพาะเจ้าของ (`OWNER`)** (ยุบ `approvals.vue` มารวมไว้ที่นี่แล้ว)
  8. `reports.vue` (`/reports`) — รายงานแบบ 4 แท็บสลับดูทีละหมวด: รายรับ–รายจ่าย, ยอดค้างชำระ, สถานะห้องว่าง และสรุปจอง/สัญญา/คืนห้อง
  9. `login.vue` (`/login`) — เข้าสู่ระบบด้วยบัญชีตัวอย่างและปุ่มสลับ 3 บทบาทสาธิต แยกปลายทางตามสิทธิ์
  10. `users.vue` (`/users`) — จัดการบัญชีผู้ดูแล (เฉพาะเจ้าของ), ผูกบัญชีผู้เช่ากับสัญญาปัจจุบัน (`activeRentals`), เปิด/ปิดใช้งาน และรีเซ็ตรหัสผ่าน (ตัด `/account` ออก)
  11. `my-billing.vue` (`/my-billing`) — หน้าผู้เช่าดูเฉพาะบิลของสัญญาตัวเอง เปิดเอกสาร และแนบสลิปโอนรอผู้ดูแลตรวจ

## ผลตรวจล่าสุด (1 ธันวาคม 2569)

- **`[Verified: Test]`:** `node --test tests/demo-billing.test.mjs tests/demo-billing-documents.test.mjs tests/demo-expenses.test.mjs` ผ่านครบ **22 / 22** กรณี (ครอบคลุมเดือนถัดไป, ข้ามปี, เดือนสั้น, เพดานค่าปรับ 30 วัน, Pro-rate ผลต่างวัน, เอกสาร/สลิป และรายจ่าย/อนุมัติ)
- **`[Verified: Compiler]`:** ติดตั้ง `typescript` และ `vue-tsc` แล้ว รัน `npx nuxi typecheck` ผ่าน **0 Error** ทั้งโปรเจค
- **หมายเหตุต้นแบบ Phase 2:** ข้อมูลทั้งหมดเก็บใน `useState` ของเบราว์เซอร์ (รีเฟรชแล้วเริ่มใหม่) ยังไม่มีฐานข้อมูล PostgreSQL, `server/api/` หรือ Session ฝั่ง Server (เริ่มใน Phase 3–4 หลังนำเสนอ)

อ่านคำอธิบายเพิ่มเติมได้ที่ [บทสอนหน้าบิล](./BILLING-CODE-LESSON.md), [บทสอนหน้ารายจ่าย](./EXPENSES-CODE-LESSON.md) และ [คู่มืออ่านโค้ดทีละบรรทัด](./CODE-LINE-GUIDE.md)

## เริ่มอ่านและเปิดโปรเจกต์

ใช้ `npm run dev` ในโฟลเดอร์โปรเจกต์ แล้วเปิด URL ที่ terminal แสดง
`package.json` กำหนดคำสั่งและ dependency ส่วน `package-lock.json` เก็บรุ่นที่ติดตั้ง
`nuxt.config.ts` ตั้งค่าระดับแอป ส่วน `tsconfig.json` อ้าง config ที่ Nuxt สร้างใน `.nuxt`
ถ้าหา alias `~` หรือ `#app` ไม่พบ ให้ตรวจการติดตั้ง dependency และลอง `npx nuxt prepare`
`public/` เก็บไฟล์ที่เปิดตรงจาก URL ได้ เช่น `/favicon.ico`
`.gitignore` กัน dependency ไฟล์ที่สร้างอัตโนมัติและค่า environment จากการติดตามของ Git

## โค้ดแต่ละไฟล์เชื่อมกันอย่างไร

- `app/app.vue` มี NuxtPage ซึ่งแสดงหน้าตาม URL
- `app/pages/index.vue` เป็นหน้า `/` มี NuxtLink ไปหน้าต่าง ๆ
- `app/pages/room.vue` เป็นหน้า `/room` รวม script setup, template และ style scoped ไว้ในไฟล์เดียว
- ใน script setup ของ room.vue เรียก `useRoomList()` แล้วรับชื่อที่ template ใช้ด้วยการ destructure
- `app/composables/useRoomList.ts` มี useSharedRooms เป็นข้อมูลห้องร่วม ส่วน useRoomList จัดการฟอร์ม ค้นหา กรอง เพิ่ม และแก้ไข
- `app/pages/bookings.vue` เป็นหน้า `/bookings` รวม TypeScript ฟอร์ม ตาราง และ CSS
- ฟังก์ชัน addBooking ใน script setup ของ bookings.vue ตรวจฟอร์มแล้วเพิ่มข้อมูลลง state ของ useDormDemo
- `app/composables/useDormDemo.ts` เก็บ state ของ bookings/rentals และคำนวณ demoRooms จากห้องร่วมที่มีสถานะ VACANT
- `app/pages/rentals.vue` รวม TypeScript/HTML/CSS สร้างสัญญาจากจองหรือกรอกตรงได้ และเปลี่ยนห้องเป็น OCCUPIED หลังบันทึก
- `app/pages/checkouts.vue` รวมฟอร์มเลือก ID สัญญาปัจจุบัน วันคืน ผลตรวจ ปุ่มยืนยันคืนห้องตัวอย่าง และประวัติ
- `server/` ยังไม่มี API และโปรเจกต์ยังไม่มี schema หรือการเชื่อม PostgreSQL

## ตัวอย่างการไหลของข้อมูล

### เพิ่มห้อง 104

1. input ใน room.vue ใช้ v-model เปลี่ยน form.number ใน useRoomList.ts
2. submit.prevent เรียก saveRoom หลังผ่านการตรวจ required/min/step ของเบราว์เซอร์
3. saveRoom ตัดช่องว่าง เช็กเลขซ้ำและค่าเช่ามากกว่า 0 จากนั้น push เข้า rooms
4. computed คำนวณ visibleRooms ใหม่ ตารางใช้ v-for แสดงเฉพาะห้องที่ผ่าน search และ statusFilter
5. ถ้าค้นหา 102 ค้างอยู่ ห้อง 104 จะอยู่ใน rooms แต่ไม่แสดงในตาราง

### จองห้อง 101

1. ช่องกรอกใน bookings.vue ผูกกับ form ที่สร้างใน bookings.vue
2. addBooking อ่าน form เช็กชื่อและวันที่ รวมถึงเลขห้องที่ยังอยู่ใน availableRooms
3. push รายการเข้า bookings ของ useDormDemo.ts แล้วล้าง form
4. ตารางอ่าน bookings จึงมีแถวใหม่ ส่วน availableRooms กรอง 101 ออก
5. useState เก็บรายการระหว่างเปลี่ยนหน้าผ่าน NuxtLink การรีเฟรชจะเริ่ม state ว่างใหม่
6. หน้าสัญญาเรียก useDormDemo แล้ว เมื่อเลือกการจองจะเติมฟอร์มและตรวจความพร้อมก่อนเพิ่มลง rentals

## อยากเปลี่ยนอะไรให้เปิดตรงไหน

| สิ่งที่ต้องการแก้ | ตำแหน่ง |
|---|---|
| ชื่อเมนูและปลายทาง | NuxtLink ใน app/pages/index.vue |
| หัวข้อ คำอธิบาย ช่องกรอก และหัวตาราง | template ของหน้าใน app/pages |
| ห้องเริ่มต้น ค่าเช่า ประเภท สถานะของ /room | รายการเริ่มต้นใน useSharedRooms ใน useRoomList.ts |
| ประเภทห้องและชื่อสถานะที่แสดง | roomTypes และ roomStatuses ใน useRoomList.ts |
| ค่าเริ่มต้นของฟอร์มห้อง | emptyForm ใน useRoomList.ts |
| เงื่อนไขตรวจห้องและบันทึก | saveRoom ใน useRoomList.ts |
| ห้องตัวเลือกในหน้าจอง | เพิ่มห้องที่ /room; demoRooms ใน useDormDemo.ts คัดเฉพาะ VACANT |
| ค่าเริ่มต้นฟอร์มจอง | emptyForm ใน bookings.vue |
| เงื่อนไขห้องที่จองได้ | availableRooms ใน useDormDemo.ts |
| เงื่อนไขตรวจและข้อมูลที่บันทึกการจอง | addBooking ใน bookings.vue |
| สี ระยะขอบ ขนาดช่อง ตาราง | บล็อก style scoped ท้ายไฟล์ .vue ของหน้านั้น |

ถ้าเพิ่มฟิลด์ใหม่ เช่น หมายเหตุการจอง ต้องแก้ให้ครบทั้ง Booking, emptyForm, input/v-model, addBooking และตำแหน่งแสดงในตาราง
ชื่อ field ต้องตรงกัน หากมี API ในอนาคตต้องปรับข้อมูลขาเข้าและขาออกของ API ให้สอดคล้องด้วย

## ไล่บั๊กตามอาการ

| อาการ | จุดตรวจและวิธีตรวจ |
|---|---|
| หน้าเปิดไม่ได้หรือแจ้งชื่อประกาศซ้ำ | ดู terminal และ Console ตรวจ import กับ const/interface ชื่อซ้ำ เช่น demoRooms และ Booking ต้องประกาศที่ต้นทางเดียว |
| คลิกเพิ่มแล้วเงียบ | ตรวจ required/min/step ที่เบราว์เซอร์แจ้งก่อน ถ้าเข้า handler แล้วให้ดู errorMessage และ return ใน saveRoom/addBooking |
| ฟอร์มไม่อัปเดต | ตรวจ v-model ว่าตรงกับ field ใน form และประกาศหรือรับตัวแปรใน script setup หรือไม่ |
| เพิ่มห้องแล้วไม่เห็น | ตรวจจำนวน rooms แล้วล้าง search และ statusFilter เพื่อแยกปัญหาการบันทึกออกจากการกรอง |
| ห้องหายจากตัวเลือกจอง | ตรวจ demoRooms แล้วดูว่ามีเลขนั้นใน bookings หรือ rentals หรือไม่ |
| เพิ่มห้องใน /room แต่หน้าจองไม่เห็น | ทุกหน้าใช้ useSharedRooms แล้ว ให้ตรวจสถานะ VACANT และมีจองหรือสัญญาของเลขห้องนั้นอยู่หรือไม่ |
| ห้องตัวเลือกจองไม่ตรงสถานะห้องพัก | demoRooms อ่านสถานะจากห้องร่วม คัดเฉพาะ VACANT แล้วหน้าจองกันรายการที่มี bookings/rentals เพิ่ม |
| เปลี่ยนหน้าแล้วห้องที่แก้หาย | rooms/bookings/rentals ใช้ useState ควรคงอยู่เมื่อเปลี่ยนผ่าน NuxtLink ให้ตรวจว่ามีการ refresh หรือโหลดหน้าใหม่หรือไม่ |
| รีเฟรชแล้วข้อมูลจองหาย | เป็นพฤติกรรมปัจจุบันของข้อมูลทดลอง ยังไม่มีการบันทึกถาวร |
| หน้า /rentals ไม่เห็นการจอง | ตรวจ pendingBookings ใน rentals.vue ห้องต้องอยู่ใน demoRooms และยังไม่มีสัญญา |
| CSS ไม่แสดง | ตรวจ style scoped ท้ายไฟล์ .vue และชื่อ class ใน template ให้ตรงกับ selector; ใช้ DevTools ดู Styles ของ element |
| ไม่เห็น log ใน Console ของเบราว์เซอร์ | Nuxt มีการ render ฝั่ง server ด้วย ให้ดู terminal ที่รัน npm run dev เพิ่มเติม |

เปิด DevTools ของเบราว์เซอร์ด้วย F12 ดู Console เพื่ออ่านข้อความ error และ Styles เพื่อตรวจ CSS
ใช้ breakpoint หรือ console.log ชั่วคราวที่ต้น handler เพื่อดูว่าเหตุการณ์เข้าฟังก์ชันหรือยัง แล้วตรวจค่า form ก่อนบันทึก
ข้อมูลชื่อผู้จองที่ใช้ทดลองควรเป็นชื่อสมมติ เมื่อตรวจเสร็จให้เอา log ข้อมูลออก
Network จะมีประโยชน์เมื่อต่อ API ปัจจุบันการเพิ่มห้องและจองเปลี่ยน state ในเบราว์เซอร์ จึงไม่มี request บันทึกข้อมูล

## โครงสร้าง Vue Single File Components

หน้าหนึ่งประกอบด้วยสามบล็อกในไฟล์ .vue เดียว

- script setup lang="ts" — imports, ref, computed และฟังก์ชันของหน้า ตัวแปรใช้ใน template ได้โดยตรง
- template — โครง HTML, v-model, v-for และปุ่มที่เรียกฟังก์ชัน
- style scoped — CSS ของหน้านั้น เปลี่ยนหน้าตาที่บล็อกนี้

useRoomList.ts และ useDormDemo.ts ยังเป็น composables เพราะใช้จัดการข้อมูลร่วมระหว่างหน้า
ไฟล์ TS/CSS เดิมของ room, bookings, rentals และ checkouts รวมแปดไฟล์ถูกย้ายเนื้อหาเข้า .vue แล้ว
เวลาทำหน้าใหม่ให้ใช้รูปแบบเดียวกัน โค้ดที่หลายหน้าต้องใช้จึงค่อยแยกเป็น composable หรือ component ตามหน้าที่
