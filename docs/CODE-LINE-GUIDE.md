# อ่านโค้ดทีละบรรทัดและจุดแก้ข้อมูล

ปรับตาม Vue Single File Components และวงจรคืนห้องตัวอย่าง วันที่ 12 พฤศจิกายน 2569 คลิกเลขบรรทัดเพื่อเปิดโค้ดจริง เมื่อแก้ไฟล์เลขอาจขยับ ให้ค้นหาโค้ดด้วย Ctrl+F ควบคู่กัน

## รูปแบบปัจจุบัน

แต่ละหน้าใน app/pages มี script setup lang="ts", template และ style scoped ในไฟล์เดียว ตัวแปรและฟังก์ชันใน script setup ใช้ใน template ได้โดยตรง ส่วน composables เก็บข้อมูลและตรรกะร่วม

- แก้การทำงานของหน้าใน script setup ด้านบน
- แก้ช่องกรอก ปุ่ม ตาราง และข้อความใน template
- แก้สี ขนาด และระยะห่างใน style scoped ท้ายหน้า
- แก้ข้อมูลห้องตั้งต้นใน useSharedRooms และกฎห้องใน useRoomList.ts
- แก้ข้อมูลจอง/สัญญาที่ใช้ร่วมกันใน useDormDemo.ts

## สัญลักษณ์ที่พบบ่อย

- ref เก็บค่าที่ Vue ติดตาม ใน TypeScript อ่านผ่าน .value ใน template ใช้ชื่อได้โดยตรง
- computed คำนวณค่าตามข้อมูลที่อ่าน filter คัดรายการ some ตรวจว่าพบอย่างน้อยหนึ่งรายการ find หารายการแรก
- v-model เชื่อมช่องกรอกสองทาง v-for วนรายการ v-if แสดงตามเงื่อนไข
- @submit.prevent กันการส่งฟอร์มแบบโหลดใหม่แล้วเรียก handler ส่วน @click เรียกเมื่อกดปุ่ม
- === เท่ากัน !== ไม่เท่ากัน && และ || หรือ ! ปฏิเสธ => ฟังก์ชันลูกศร
- return ออกจากฟังก์ชันพร้อมผลลัพธ์ถ้ามี script setup ไม่ต้อง return ตัวแปรให้ template

ตารางไฟล์เดิมอธิบายบรรทัดโค้ดที่ไม่ว่าง ข้ามคอมเมนต์ซึ่งอธิบายไว้ในโค้ดแล้ว ส่วนโมดูลบิลที่เพิ่มวันที่ 12 พฤศจิกายน 2569 ดูจุดสำคัญท้ายเอกสารและหัวข้อหน้าบิลใน PROJECT-GUIDE.md

## จุดแก้ที่ใช้บ่อย

- [ค่าเช่าห้อง 101](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:44)
- [เงื่อนไขบันทึกการจอง](D:/Pro/dorm-management-v2/app/pages/bookings.vue:34)
- [สถานะเมื่อสร้างสัญญาสำเร็จ](D:/Pro/dorm-management-v2/app/pages/rentals.vue:118)
- [ตรวจข้อมูลก่อนคืนห้อง](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:36)
- [ความกว้างหน้าห้องพัก](D:/Pro/dorm-management-v2/app/pages/room.vue:116)

## app/app.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [2](D:/Pro/dorm-management-v2/app/app.vue:2) | <code>&lt;template&gt;</code> | เริ่มโครง HTML ที่ Vue จะนำไปแสดง ถ้าอยู่ภายในฟอร์ม template ใช้รวมหลาย element โดยไม่สร้างกล่อง DOM เพิ่ม |
| [3](D:/Pro/dorm-management-v2/app/app.vue:3) | <code>&lt;NuxtPage /&gt;</code> | แสดงคอมโพเนนต์หน้าใน pages ตาม URL ปัจจุบัน เช่น /room เลือก room.vue |
| [4](D:/Pro/dorm-management-v2/app/app.vue:4) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |

## app/pages/bookings.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [2](D:/Pro/dorm-management-v2/app/pages/bookings.vue:2) | <code>&lt;script setup lang="ts"&gt;</code> | เริ่ม TypeScript แบบ script setup ตัวแปรและฟังก์ชันด้านในใช้กับ template ได้โดยตรง |
| [4](D:/Pro/dorm-management-v2/app/pages/bookings.vue:4) | <code>import { computed, ref } from 'vue'</code> | นำเข้า computed สำหรับค่าที่คำนวณตามข้อมูล และ ref สำหรับค่าที่ Vue ติดตามการเปลี่ยนแปลง |
| [5](D:/Pro/dorm-management-v2/app/pages/bookings.vue:5) | <code>import { useDormDemo, type Booking } from '~/composables/useDormDemo'</code> | นำเข้าฟังก์ชันข้อมูลร่วมและ type จอง ส่วน demoRooms จะรับตอนเรียกฟังก์ชันใน setup |
| [11](D:/Pro/dorm-management-v2/app/pages/bookings.vue:11) | <code>function emptyForm(): Pick&lt;Booking, 'roomNumber' &#124; 'guestName' &#124; 'moveInDate'&gt; {</code> | เลือกเฉพาะฟิลด์ฟอร์มจาก type ส่วน ID และสถานะสร้างเมื่อบันทึก |
| [12](D:/Pro/dorm-management-v2/app/pages/bookings.vue:12) | <code>return {</code> | เริ่ม object ที่ฟังก์ชันนี้คืนให้ผู้เรียก ใช้ใน emptyForm หรือ composable ตามตำแหน่ง |
| [13](D:/Pro/dorm-management-v2/app/pages/bookings.vue:13) | <code>roomNumber: '',</code> | ตั้งเลขห้องในฟอร์มเป็นข้อความว่าง |
| [14](D:/Pro/dorm-management-v2/app/pages/bookings.vue:14) | <code>guestName: '',</code> | ตั้งชื่อผู้จองในฟอร์มเป็นข้อความว่าง |
| [15](D:/Pro/dorm-management-v2/app/pages/bookings.vue:15) | <code>moveInDate: ''</code> | ตั้งวันที่เข้าพักในฟอร์มเป็นข้อความว่าง |
| [16](D:/Pro/dorm-management-v2/app/pages/bookings.vue:16) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [17](D:/Pro/dorm-management-v2/app/pages/bookings.vue:17) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [19](D:/Pro/dorm-management-v2/app/pages/bookings.vue:19) | <code>const { rooms, bookings, activeBookings, activeRentals, demoRooms } = useDormDemo()</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [20](D:/Pro/dorm-management-v2/app/pages/bookings.vue:20) | <code>const form = ref(emptyForm())</code> | สร้างข้อมูลฟอร์ม reactive จากค่าเริ่มต้น Vue ติดตามการเปลี่ยน field ภายในให้ |
| [21](D:/Pro/dorm-management-v2/app/pages/bookings.vue:21) | <code>const errorMessage = ref('')</code> | เก็บข้อความข้อผิดพลาด เริ่มต้นไม่แสดงข้อความ |
| [26](D:/Pro/dorm-management-v2/app/pages/bookings.vue:26) | <code>const availableRooms = computed(() =&gt;</code> | คำนวณ array ห้องที่ยังเลือกจองได้ใหม่เมื่อข้อมูลที่อ่านเปลี่ยน |
| [27](D:/Pro/dorm-management-v2/app/pages/bookings.vue:27) | <code>demoRooms.value.filter(roomNumber =&gt;</code> | อ่าน array เลขห้องว่างผ่าน .value แล้วกรองห้องที่ถูกใช้งานในจอง/สัญญา |
| [28](D:/Pro/dorm-management-v2/app/pages/bookings.vue:28) | <code>!activeBookings.value.some(booking =&gt; booking.roomNumber === roomNumber)</code> | อ่านเฉพาะจองที่ยังไม่ทำสัญญา ประวัติจองที่แปลงแล้วไม่กันห้อง |
| [29](D:/Pro/dorm-management-v2/app/pages/bookings.vue:29) | <code>&amp;&amp; !activeRentals.value.some(rental =&gt; rental.roomNumber === roomNumber),</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [30](D:/Pro/dorm-management-v2/app/pages/bookings.vue:30) | <code>),</code> | จบการเรียกฟังก์ชันภายใน แล้วคั่น argument ของฟังก์ชันที่ครอบอยู่ |
| [31](D:/Pro/dorm-management-v2/app/pages/bookings.vue:31) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [34](D:/Pro/dorm-management-v2/app/pages/bookings.vue:34) | <code>function addBooking() {</code> | เริ่มฟังก์ชันรับ submit จากฟอร์มจอง |
| [35](D:/Pro/dorm-management-v2/app/pages/bookings.vue:35) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [36](D:/Pro/dorm-management-v2/app/pages/bookings.vue:36) | <code>const { roomNumber, moveInDate } = form.value</code> | แยกเลขห้องกับวันที่เข้าพักจากค่าฟอร์มปัจจุบัน |
| [37](D:/Pro/dorm-management-v2/app/pages/bookings.vue:37) | <code>const guestName = form.value.guestName.trim()</code> | อ่านชื่อผู้จองและตัดช่องว่างหัวท้ายก่อนตรวจ |
| [40](D:/Pro/dorm-management-v2/app/pages/bookings.vue:40) | <code>if (!guestName &#124;&#124; !moveInDate) {</code> | ถ้าชื่อว่างหรือวันที่ว่างอย่างใดอย่างหนึ่ง ให้เข้า if |
| [41](D:/Pro/dorm-management-v2/app/pages/bookings.vue:41) | <code>errorMessage.value = 'กรุณากรอกชื่อผู้จองและวันที่เข้าพัก'</code> | ตั้งข้อความแจ้งข้อผิดพลาด ถ้าอยากเปลี่ยนคำเตือนให้แก้ข้อความในเครื่องหมายคำพูดของบรรทัดนี้ |
| [42](D:/Pro/dorm-management-v2/app/pages/bookings.vue:42) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [43](D:/Pro/dorm-management-v2/app/pages/bookings.vue:43) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [44](D:/Pro/dorm-management-v2/app/pages/bookings.vue:44) | <code>const room = rooms.value.find(item =&gt; item.number === roomNumber)</code> | ประกาศค่าหรือข้อมูลที่ใช้ตรวจและบันทึกในขั้นตอนนี้ |
| [45](D:/Pro/dorm-management-v2/app/pages/bookings.vue:45) | <code>if (!room &#124;&#124; !availableRooms.value.includes(roomNumber)) {</code> | ตรวจเงื่อนไขก่อนดำเนินการในบล็อกถัดไป |
| [46](D:/Pro/dorm-management-v2/app/pages/bookings.vue:46) | <code>errorMessage.value = 'กรุณาเลือกห้องที่ยังว่าง'</code> | ตั้งข้อความแจ้งข้อผิดพลาด ถ้าอยากเปลี่ยนคำเตือนให้แก้ข้อความในเครื่องหมายคำพูดของบรรทัดนี้ |
| [47](D:/Pro/dorm-management-v2/app/pages/bookings.vue:47) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [48](D:/Pro/dorm-management-v2/app/pages/bookings.vue:48) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [51](D:/Pro/dorm-management-v2/app/pages/bookings.vue:51) | <code>bookings.value.push({</code> | เริ่มสร้าง object เพื่อเพิ่มการจองท้าย state ร่วม |
| [52](D:/Pro/dorm-management-v2/app/pages/bookings.vue:52) | <code>id: Math.max(0, ...bookings.value.map(booking =&gt; booking.id)) + 1,</code> | ID ไม่ซ้ำของรายการ เก็บประวัติเดิมไว้จึงไม่ใช้ ID สัญญาซ้ำ |
| [53](D:/Pro/dorm-management-v2/app/pages/bookings.vue:53) | <code>roomId: room.id,</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [54](D:/Pro/dorm-management-v2/app/pages/bookings.vue:54) | <code>rentalId: null,</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [55](D:/Pro/dorm-management-v2/app/pages/bookings.vue:55) | <code>roomNumber,</code> | ใช้ค่า roomNumber ที่อ่านจากฟอร์มเป็น field ชื่อเดียวกันใน object |
| [56](D:/Pro/dorm-management-v2/app/pages/bookings.vue:56) | <code>guestName,</code> | ใช้ค่า guestName ที่ตัดช่องว่างแล้วเป็น field ชื่อเดียวกันใน object |
| [57](D:/Pro/dorm-management-v2/app/pages/bookings.vue:57) | <code>moveInDate</code> | ใช้วันที่เข้าพักจากฟอร์มเป็น field moveInDate ของข้อมูลจอง |
| [58](D:/Pro/dorm-management-v2/app/pages/bookings.vue:58) | <code>})</code> | ปิด object และจบการเรียกฟังก์ชันที่เปิดไว้ |
| [59](D:/Pro/dorm-management-v2/app/pages/bookings.vue:59) | <code>form.value = emptyForm()</code> | แทนข้อมูลฟอร์มด้วย object เริ่มต้นใหม่ ช่องที่ใช้ v-model จึงถูกล้าง |
| [60](D:/Pro/dorm-management-v2/app/pages/bookings.vue:60) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [63](D:/Pro/dorm-management-v2/app/pages/bookings.vue:63) | <code>&lt;/script&gt;</code> | จบส่วน TypeScript ของหน้า |
| [65](D:/Pro/dorm-management-v2/app/pages/bookings.vue:65) | <code>&lt;template&gt;</code> | เริ่มโครง HTML ที่ Vue จะนำไปแสดง ถ้าอยู่ภายในฟอร์ม template ใช้รวมหลาย element โดยไม่สร้างกล่อง DOM เพิ่ม |
| [66](D:/Pro/dorm-management-v2/app/pages/bookings.vue:66) | <code>&lt;main class="booking-page"&gt;</code> | เริ่มเนื้อหาหลักของหน้า / ใช้คลาส booking-page เชื่อมกับ selector ใน CSS |
| [67](D:/Pro/dorm-management-v2/app/pages/bookings.vue:67) | <code>&lt;NuxtLink to="/"&gt;กลับหน้าแรก&lt;/NuxtLink&gt;</code> | สร้างลิงก์ภายในแอปไป / เปลี่ยน to ถ้าต้องการปลายทางอื่น และเปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อเมนู |
| [68](D:/Pro/dorm-management-v2/app/pages/bookings.vue:68) | <code>&lt;h1&gt;การจองห้องพัก&lt;/h1&gt;</code> | แสดงหัวข้อหลัก เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ |
| [72](D:/Pro/dorm-management-v2/app/pages/bookings.vue:72) | <code>&lt;form @submit.prevent="addBooking"&gt;</code> | สร้างฟอร์ม .prevent กันการส่งฟอร์มแบบโหลดหน้าใหม่ แล้วเรียก addBooking เมื่อ submit ผ่านการตรวจของเบราว์เซอร์ |
| [73](D:/Pro/dorm-management-v2/app/pages/bookings.vue:73) | <code>&lt;label for="room-number"&gt;ห้องว่าง&lt;/label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [74](D:/Pro/dorm-management-v2/app/pages/bookings.vue:74) | <code>&lt;select id="room-number" v-model="form.roomNumber" required&gt;</code> | สร้างช่องเลือกจาก option ที่อยู่ภายใน / เชื่อมสองทางกับ form.roomNumber / required บังคับกรอกก่อน submit |
| [75](D:/Pro/dorm-management-v2/app/pages/bookings.vue:75) | <code>&lt;option value="" disabled&gt;เลือกห้อง&lt;/option&gt;</code> | สร้างตัวเลือก ค่าว่างสำหรับแสดงคำชวนเลือก และ disabled กันเลือกกลับไปเป็นค่าจริง |
| [76](D:/Pro/dorm-management-v2/app/pages/bookings.vue:76) | <code>&lt;option</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select |
| [77](D:/Pro/dorm-management-v2/app/pages/bookings.vue:77) | <code>v-for="roomNumber in availableRooms"</code> | วน array availableRooms สร้าง option หนึ่งตัวต่อหนึ่งเลขห้อง และตั้งชื่อตัวแปรแต่ละรอบว่า roomNumber |
| [78](D:/Pro/dorm-management-v2/app/pages/bookings.vue:78) | <code>:key="roomNumber"</code> | ให้ Vue แยกแต่ละรายการด้วย key ที่ไม่ซ้ำ เพื่ออัปเดต DOM ถูกแถวเมื่อข้อมูลเปลี่ยน |
| [79](D:/Pro/dorm-management-v2/app/pages/bookings.vue:79) | <code>:value="roomNumber"</code> | ผูกค่า option กับตัวแปรในเครื่องหมายคำพูด เมื่อเลือก option ค่านี้จะเข้า v-model |
| [80](D:/Pro/dorm-management-v2/app/pages/bookings.vue:80) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [81](D:/Pro/dorm-management-v2/app/pages/bookings.vue:81) | <code>{{ roomNumber }}</code> | นำค่าตัวแปรระหว่าง {{ }} มาแสดงเป็นข้อความ ใน template ไม่ต้องเขียน .value ของ ref |
| [82](D:/Pro/dorm-management-v2/app/pages/bookings.vue:82) | <code>&lt;/option&gt;</code> | ปิดแท็ก option ที่เปิดไว้ก่อนหน้า |
| [83](D:/Pro/dorm-management-v2/app/pages/bookings.vue:83) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [86](D:/Pro/dorm-management-v2/app/pages/bookings.vue:86) | <code>&lt;label for="guest-name"&gt;ชื่อผู้จอง&lt;/label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [87](D:/Pro/dorm-management-v2/app/pages/bookings.vue:87) | <code>&lt;input id="guest-name" v-model="form.guestName" required&gt;</code> | สร้างช่องกรอก ข้อความ / เชื่อมสองทางกับ form.guestName / required บังคับกรอกก่อน submit |
| [89](D:/Pro/dorm-management-v2/app/pages/bookings.vue:89) | <code>&lt;label for="move-in-date"&gt;วันที่เข้าพัก&lt;/label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [90](D:/Pro/dorm-management-v2/app/pages/bookings.vue:90) | <code>&lt;input id="move-in-date" v-model="form.moveInDate" type="date" required&gt;</code> | สร้างช่องกรอก วันที่ / เชื่อมสองทางกับ form.moveInDate / required บังคับกรอกก่อน submit |
| [92](D:/Pro/dorm-management-v2/app/pages/bookings.vue:92) | <code>&lt;p v-if="errorMessage" role="alert"&gt;{{ errorMessage }}&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ errorMessage เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ / แสดงค่าจาก  errorMessage  |
| [93](D:/Pro/dorm-management-v2/app/pages/bookings.vue:93) | <code>&lt;p v-if="!availableRooms.length"&gt;ห้องตัวอย่างถูกจองครบแล้ว&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ !availableRooms.length เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ |
| [95](D:/Pro/dorm-management-v2/app/pages/bookings.vue:95) | <code>&lt;button type="submit" :disabled="!availableRooms.length"&gt;</code> | สร้างปุ่ม ส่งฟอร์ม / ปิดปุ่มเมื่อ !availableRooms.length เป็นจริง จึงกันเพิ่มเมื่อไม่มีห้องให้เลือก |
| [96](D:/Pro/dorm-management-v2/app/pages/bookings.vue:96) | <code>เพิ่มการจอง</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [97](D:/Pro/dorm-management-v2/app/pages/bookings.vue:97) | <code>&lt;/button&gt;</code> | ปิดแท็ก button ที่เปิดไว้ก่อนหน้า |
| [98](D:/Pro/dorm-management-v2/app/pages/bookings.vue:98) | <code>&lt;/form&gt;</code> | ปิดแท็ก form ที่เปิดไว้ก่อนหน้า |
| [100](D:/Pro/dorm-management-v2/app/pages/bookings.vue:100) | <code>&lt;h2&gt;รายการจอง&lt;/h2&gt;</code> | แสดงหัวข้อรอง เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ |
| [101](D:/Pro/dorm-management-v2/app/pages/bookings.vue:101) | <code>&lt;p v-if="!bookings.length"&gt;ยังไม่มีรายการจอง&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ !bookings.length เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ |
| [104](D:/Pro/dorm-management-v2/app/pages/bookings.vue:104) | <code>&lt;table v-else&gt;</code> | เริ่มตารางรายการ |
| [105](D:/Pro/dorm-management-v2/app/pages/bookings.vue:105) | <code>&lt;thead&gt;</code> | เริ่มกลุ่มหัวคอลัมน์ |
| [106](D:/Pro/dorm-management-v2/app/pages/bookings.vue:106) | <code>&lt;tr&gt;</code> | สร้างแถวตาราง |
| [107](D:/Pro/dorm-management-v2/app/pages/bookings.vue:107) | <code>&lt;th scope="col"&gt;เลขห้อง&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [108](D:/Pro/dorm-management-v2/app/pages/bookings.vue:108) | <code>&lt;th scope="col"&gt;ชื่อผู้จอง&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [109](D:/Pro/dorm-management-v2/app/pages/bookings.vue:109) | <code>&lt;th scope="col"&gt;วันที่เข้าพัก&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [110](D:/Pro/dorm-management-v2/app/pages/bookings.vue:110) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [111](D:/Pro/dorm-management-v2/app/pages/bookings.vue:111) | <code>&lt;/thead&gt;</code> | ปิดแท็ก thead ที่เปิดไว้ก่อนหน้า |
| [112](D:/Pro/dorm-management-v2/app/pages/bookings.vue:112) | <code>&lt;tbody&gt;</code> | เริ่มกลุ่มแถวข้อมูล |
| [113](D:/Pro/dorm-management-v2/app/pages/bookings.vue:113) | <code>&lt;tr v-for="booking in bookings" :key="booking.id"&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [114](D:/Pro/dorm-management-v2/app/pages/bookings.vue:114) | <code>&lt;td&gt;{{ booking.roomNumber }}&lt;/td&gt;</code> | สร้างช่องข้อมูลในแถว / แสดงค่าจาก  booking.roomNumber  |
| [115](D:/Pro/dorm-management-v2/app/pages/bookings.vue:115) | <code>&lt;td&gt;{{ booking.guestName }}{{ booking.rentalId !== null ? ' (ทำสัญญาแล้ว)' : '' }}&lt;/td&gt;</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [116](D:/Pro/dorm-management-v2/app/pages/bookings.vue:116) | <code>&lt;td&gt;{{ booking.moveInDate }}&lt;/td&gt;</code> | สร้างช่องข้อมูลในแถว / แสดงค่าจาก  booking.moveInDate  |
| [117](D:/Pro/dorm-management-v2/app/pages/bookings.vue:117) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [118](D:/Pro/dorm-management-v2/app/pages/bookings.vue:118) | <code>&lt;/tbody&gt;</code> | ปิดแท็ก tbody ที่เปิดไว้ก่อนหน้า |
| [119](D:/Pro/dorm-management-v2/app/pages/bookings.vue:119) | <code>&lt;/table&gt;</code> | ปิดแท็ก table ที่เปิดไว้ก่อนหน้า |
| [120](D:/Pro/dorm-management-v2/app/pages/bookings.vue:120) | <code>&lt;/main&gt;</code> | ปิดแท็ก main ที่เปิดไว้ก่อนหน้า |
| [121](D:/Pro/dorm-management-v2/app/pages/bookings.vue:121) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [123](D:/Pro/dorm-management-v2/app/pages/bookings.vue:123) | <code>&lt;style scoped&gt;</code> | เริ่ม CSS ในไฟล์เดียวกัน scoped จำกัดรูปแบบกับ element ของคอมโพเนนต์นี้ |
| [126](D:/Pro/dorm-management-v2/app/pages/bookings.vue:126) | <code>.booking-page {</code> | เริ่มกฎสำหรับ หน้าจอง |
| [127](D:/Pro/dorm-management-v2/app/pages/bookings.vue:127) | <code>max-width: 56rem;</code> | ความกว้างสูงสุด เปลี่ยนค่าถ้าต้องการให้หน้ากว้างขึ้น กำหนดเป็น 56rem |
| [128](D:/Pro/dorm-management-v2/app/pages/bookings.vue:128) | <code>margin-inline: auto;</code> | ระยะขอบซ้ายขวาตามทิศทางข้อความ auto ใช้จัดกึ่งกลาง กำหนดเป็น auto |
| [129](D:/Pro/dorm-management-v2/app/pages/bookings.vue:129) | <code>padding: 2rem 1rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 2rem 1rem |
| [130](D:/Pro/dorm-management-v2/app/pages/bookings.vue:130) | <code>font-family: system-ui, sans-serif;</code> | ชุดฟอนต์ ไล่ใช้ตามลำดับที่มีในเครื่อง กำหนดเป็น system-ui, sans-serif |
| [131](D:/Pro/dorm-management-v2/app/pages/bookings.vue:131) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [133](D:/Pro/dorm-management-v2/app/pages/bookings.vue:133) | <code>.booking-page label {</code> | เริ่มกฎสำหรับ .booking-page label |
| [134](D:/Pro/dorm-management-v2/app/pages/bookings.vue:134) | <code>display: block;</code> | รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น block |
| [135](D:/Pro/dorm-management-v2/app/pages/bookings.vue:135) | <code>margin-bottom: 0.25rem;</code> | ระยะห่างด้านล่าง กำหนดเป็น 0.25rem |
| [136](D:/Pro/dorm-management-v2/app/pages/bookings.vue:136) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [139](D:/Pro/dorm-management-v2/app/pages/bookings.vue:139) | <code>.booking-page input,</code> | เลือก .booking-page input ร่วมกับ selector บรรทัดถัดไป ใช้กฎชุดเดียวกัน |
| [140](D:/Pro/dorm-management-v2/app/pages/bookings.vue:140) | <code>.booking-page select,</code> | เลือก .booking-page select ร่วมกับ selector บรรทัดถัดไป ใช้กฎชุดเดียวกัน |
| [141](D:/Pro/dorm-management-v2/app/pages/bookings.vue:141) | <code>.booking-page button {</code> | เริ่มกฎสำหรับ .booking-page button |
| [143](D:/Pro/dorm-management-v2/app/pages/bookings.vue:143) | <code>padding: 0.5rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem |
| [144](D:/Pro/dorm-management-v2/app/pages/bookings.vue:144) | <code>font: inherit;</code> | รูปแบบตัวอักษร inherit รับจาก element แม่ กำหนดเป็น inherit |
| [145](D:/Pro/dorm-management-v2/app/pages/bookings.vue:145) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [148](D:/Pro/dorm-management-v2/app/pages/bookings.vue:148) | <code>.booking-page table {</code> | เริ่มกฎสำหรับ .booking-page table |
| [149](D:/Pro/dorm-management-v2/app/pages/bookings.vue:149) | <code>width: 100%;</code> | ความกว้าง 100% เท่าพื้นที่ของ element แม่ กำหนดเป็น 100% |
| [150](D:/Pro/dorm-management-v2/app/pages/bookings.vue:150) | <code>border-collapse: collapse;</code> | การรวมเส้นขอบเซลล์ตาราง collapse รวมให้เป็นเส้นเดียว กำหนดเป็น collapse |
| [151](D:/Pro/dorm-management-v2/app/pages/bookings.vue:151) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [153](D:/Pro/dorm-management-v2/app/pages/bookings.vue:153) | <code>.booking-page th,</code> | เลือก .booking-page th ร่วมกับ selector บรรทัดถัดไป ใช้กฎชุดเดียวกัน |
| [154](D:/Pro/dorm-management-v2/app/pages/bookings.vue:154) | <code>.booking-page td {</code> | เริ่มกฎสำหรับ .booking-page td |
| [155](D:/Pro/dorm-management-v2/app/pages/bookings.vue:155) | <code>padding: 0.5rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem |
| [156](D:/Pro/dorm-management-v2/app/pages/bookings.vue:156) | <code>border-bottom: 1px solid #cbd5e1;</code> | เส้นขอบเฉพาะด้านล่าง กำหนดเป็น 1px solid #cbd5e1 |
| [157](D:/Pro/dorm-management-v2/app/pages/bookings.vue:157) | <code>text-align: left;</code> | จัดข้อความ left ชิดซ้าย right ชิดขวา กำหนดเป็น left |
| [158](D:/Pro/dorm-management-v2/app/pages/bookings.vue:158) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [159](D:/Pro/dorm-management-v2/app/pages/bookings.vue:159) | <code>&lt;/style&gt;</code> | จบ CSS ของหน้า |

## app/pages/checkouts.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [1](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:1) | <code>&lt;script setup lang="ts"&gt;</code> | เริ่ม TypeScript แบบ script setup ตัวแปรและฟังก์ชันด้านในใช้กับ template ได้โดยตรง |
| [3](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:3) | <code>import { ref } from 'vue'</code> | นำเข้า ref เพื่อสร้างค่าที่ Vue ติดตามและอัปเดตหน้าจอ |
| [4](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:4) | <code>import { useDormDemo } from '~/composables/useDormDemo'</code> | นำเข้าฟังก์ชันอ่านห้อง การจอง และสัญญาร่วม |
| [5](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:5) | <code>interface CheckoutPreview {</code> | กำหนดรูปแบบข้อมูลผลตรวจคืนห้องก่อนดำเนินการจริง |
| [6](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:6) | <code>rentalId: number</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [7](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:7) | <code>roomId: number</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [8](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:8) | <code>roomNumber: string</code> | roomNumber เก็บเลขห้องเป็นข้อความ เช่น 101 ต้องใช้ชื่อนี้ให้ตรงกับ form และ v-model |
| [9](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:9) | <code>tenantName: string</code> | tenantName เก็บชื่อผู้เช่าเป็นข้อความ |
| [10](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:10) | <code>startDate: string</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [11](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:11) | <code>returnDate: string</code> | วันที่คืนห้องเก็บเป็นข้อความ YYYY-MM-DD |
| [12](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:12) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [14](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:14) | <code>const { rooms, activeRentals, closedRentals } = useDormDemo()</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [17](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:17) | <code>const rentalId = ref&lt;number &#124; ''&gt;('')</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [18](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:18) | <code>const returnDate = ref('')</code> | เก็บวันที่คืนห้องที่ผู้ใช้กรอก |
| [19](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:19) | <code>const errorMessage = ref('')</code> | เก็บข้อความข้อผิดพลาด เริ่มต้นไม่แสดงข้อความ |
| [20](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:20) | <code>const successMessage = ref('')</code> | ข้อความยืนยันหลังการคืนห้องตัวอย่างสำเร็จ |
| [23](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:23) | <code>function validDate(value: string) {</code> | ตรวจรูปแบบและวันที่ปฏิทินจริง ปฏิเสธค่าว่างหรือวันที่ไม่มีอยู่ |
| [24](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:24) | <code>return /^\d{4}-\d{2}-\d{2}$/.test(value)</code> | ตรวจรูปแบบและวันที่ปฏิทินจริง ปฏิเสธค่าว่างหรือวันที่ไม่มีอยู่ |
| [25](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:25) | <code>&amp;&amp; Number.isFinite(Date.parse(value))</code> | ตรวจรูปแบบและวันที่ปฏิทินจริง ปฏิเสธค่าว่างหรือวันที่ไม่มีอยู่ |
| [26](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:26) | <code>&amp;&amp; new Date(value).toISOString().slice(0, 10) === value</code> | ตรวจรูปแบบและวันที่ปฏิทินจริง ปฏิเสธค่าว่างหรือวันที่ไม่มีอยู่ |
| [27](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:27) | <code>}</code> | จบบล็อกหรือการเรียกฟังก์ชันที่เปิดไว้ด้านบน |
| [30](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:30) | <code>const preview = ref&lt;CheckoutPreview &#124; null&gt;(null)</code> | เก็บผลตรวจคืนห้อง เริ่ม null จึงยังไม่แสดงส่วนผลตรวจ |
| [31](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:31) | <code>function clearPreview() {</code> | ฟังก์ชันล้างผลตรวจและข้อความ เพื่อไม่แสดงข้อมูลเก่าหลังแก้ฟอร์ม |
| [32](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:32) | <code>preview.value = null</code> | ล้างข้อมูลผลตรวจ ส่วน v-if preview ใน template จะถูกซ่อน |
| [33](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:33) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [34](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:34) | <code>successMessage.value = ''</code> | ข้อความยืนยันหลังการคืนห้องตัวอย่างสำเร็จ |
| [35](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:35) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [36](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:36) | <code>function checkCheckout() {</code> | เริ่มฟังก์ชันตรวจข้อมูลคืนห้องเมื่อกด submit |
| [37](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:37) | <code>clearPreview()</code> | ล้างผลตรวจเก่าก่อนเริ่มตรวจข้อมูลรอบใหม่ |
| [40](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:40) | <code>const rental = activeRentals.value.find(</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [41](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:41) | <code>item =&gt; item.id === rentalId.value,</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [42](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:42) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [43](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:43) | <code>const room = rooms.value.find(item =&gt; item.id === rental?.roomId)</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [44](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:44) | <code>if (!rental &#124;&#124; !room &#124;&#124; room.status !== 'OCCUPIED' &#124;&#124; !validDate(returnDate.value)) {</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [45](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:45) | <code>errorMessage.value = 'กรุณาเลือกสัญญาและวันที่คืนห้อง'</code> | กำหนดข้อความแจ้งข้อผิดพลาด แก้ข้อความในเครื่องหมายคำพูดเพื่อเปลี่ยนคำเตือน |
| [46](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:46) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [47](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:47) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [50](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:50) | <code>if (returnDate.value &lt; rental.startDate) {</code> | ปฏิเสธวันที่คืนก่อนวันเริ่มสัญญา โดยเทียบข้อความวันที่รูปแบบเดียวกัน |
| [51](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:51) | <code>errorMessage.value = 'วันคืนห้องต้องไม่ก่อนวันเริ่มสัญญา'</code> | กำหนดข้อความแจ้งข้อผิดพลาด แก้ข้อความในเครื่องหมายคำพูดเพื่อเปลี่ยนคำเตือน |
| [52](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:52) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [53](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:53) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [56](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:56) | <code>preview.value = {</code> | สร้างสำเนาข้อมูลผลตรวจ เพื่อให้ผู้ใช้ตรวจห้อง ชื่อ และวันที่ |
| [57](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:57) | <code>rentalId: rental.id,</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [58](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:58) | <code>roomId: rental.roomId,</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [59](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:59) | <code>roomNumber: rental.roomNumber,</code> | ใช้เลขห้องจากสัญญาที่หาเจอ |
| [60](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:60) | <code>tenantName: rental.tenantName,</code> | ใช้ชื่อผู้เช่าจากสัญญาที่หาเจอ |
| [61](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:61) | <code>startDate: rental.startDate,</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [62](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:62) | <code>returnDate: returnDate.value</code> | ใช้วันที่คืนห้องจากฟอร์มที่ตรวจแล้ว |
| [63](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:63) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [64](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:64) | <code>}</code> | จบบล็อกหรือการเรียกฟังก์ชันที่เปิดไว้ด้านบน |
| [66](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:66) | <code>function confirmCheckout() {</code> | ยืนยันคืนห้องตัวอย่าง ตรวจซ้ำก่อนเปลี่ยนสถานะและรักษาประวัติ |
| [67](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:67) | <code>const checked = preview.value</code> | ผลตรวจที่คัดลอกไว้ ต้องตรงกับข้อมูลล่าสุดก่อนยืนยันคืนห้อง |
| [68](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:68) | <code>if (!checked) return</code> | ผลตรวจที่คัดลอกไว้ ต้องตรงกับข้อมูลล่าสุดก่อนยืนยันคืนห้อง |
| [70](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:70) | <code>checkCheckout()</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [71](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:71) | <code>if (!preview.value &#124;&#124; JSON.stringify(preview.value) !== JSON.stringify(checked)) {</code> | ผลตรวจที่คัดลอกไว้ ต้องตรงกับข้อมูลล่าสุดก่อนยืนยันคืนห้อง |
| [72](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:72) | <code>preview.value = null</code> | ผลตรวจที่คัดลอกไว้ ต้องตรงกับข้อมูลล่าสุดก่อนยืนยันคืนห้อง |
| [73](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:73) | <code>errorMessage.value = 'ข้อมูลเปลี่ยนแล้ว กรุณาตรวจข้อมูลคืนห้องอีกครั้ง'</code> | แสดงเหตุที่ตรวจไม่ผ่านและหยุดก่อนเปลี่ยนข้อมูล |
| [74](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:74) | <code>return</code> | ส่งผลลัพธ์กลับ หรือหยุดฟังก์ชันก่อนบันทึกเมื่อข้อมูลไม่ผ่าน |
| [75](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:75) | <code>}</code> | จบบล็อกหรือการเรียกฟังก์ชันที่เปิดไว้ด้านบน |
| [76](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:76) | <code>const rental = activeRentals.value.find(item =&gt; item.id === checked.rentalId)!</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [77](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:77) | <code>const room = rooms.value.find(item =&gt; item.id === checked.roomId)!</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [78](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:78) | <code>rental.status = 'CLOSED'</code> | สถานะ ACTIVE คือสัญญาปัจจุบัน CLOSED คือคืนห้องแล้ว |
| [79](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:79) | <code>rental.returnDate = checked.returnDate</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [80](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:80) | <code>room.status = 'VACANT'</code> | กำหนดค่าข้อมูลในขั้นตอนนี้ Vue จะปรับหน้าจอเมื่อ state เปลี่ยน |
| [81](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:81) | <code>rentalId.value = ''</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [82](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:82) | <code>returnDate.value = ''</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [83](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:83) | <code>clearPreview()</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [84](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:84) | <code>successMessage.value = 'บันทึกคืนห้องตัวอย่างแล้ว ห้องพร้อมให้เช่ารอบใหม่'</code> | ข้อความยืนยันหลังการคืนห้องตัวอย่างสำเร็จ |
| [85](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:85) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [88](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:88) | <code>&lt;/script&gt;</code> | จบส่วน TypeScript ของหน้า |
| [90](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:90) | <code>&lt;template&gt;</code> | เริ่มโครง HTML ที่ Vue จะนำไปแสดง ถ้าอยู่ภายในฟอร์ม template ใช้รวมหลาย element โดยไม่สร้างกล่อง DOM เพิ่ม |
| [91](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:91) | <code>&lt;main class="checkout-page"&gt;</code> | สร้างเนื้อหาหลัก / ใช้คลาส checkout-page |
| [92](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:92) | <code>&lt;NuxtLink to="/"&gt;กลับหน้าแรก&lt;/NuxtLink&gt;</code> | สร้างลิงก์ภายในแอปไป / เปลี่ยน to ถ้าต้องการปลายทางอื่น และเปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อเมนู |
| [93](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:93) | <code>&lt;h1&gt;คืนห้องพัก&lt;/h1&gt;</code> | สร้างหัวข้อหลัก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [94](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:94) | <code>&lt;p&gt;ทดลองคืนห้องและเก็บประวัติ ข้อมูลจะเริ่มใหม่เมื่อรีเฟรช&lt;/p&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [95](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:95) | <code>&lt;p&gt;ยังไม่คำนวณยอดค้าง น้ำไฟ ค่าเสียหาย หรือเงินประกัน การยืนยันนี้เป็นการจำลองสถานะห้องเท่านั้น&lt;/p&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [96](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:96) | <code>&lt;p v-if="successMessage" role="status"&gt;{{ successMessage }}&lt;/p&gt;</code> | ข้อความยืนยันหลังการคืนห้องตัวอย่างสำเร็จ |
| [97](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:97) | <code>&lt;p v-if="errorMessage" role="alert"&gt;{{ errorMessage }}&lt;/p&gt;</code> | แสดงเหตุที่ตรวจไม่ผ่านและหยุดก่อนเปลี่ยนข้อมูล |
| [99](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:99) | <code>&lt;p v-if="!activeRentals.length"&gt;</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [100](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:100) | <code>ยังไม่มีสัญญาเช่าสำหรับดำเนินการคืนห้อง</code> | ข้อความที่แสดงใน template เปลี่ยนข้อความนี้เพื่อเปลี่ยนคำอธิบาย |
| [101](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:101) | <code>&lt;/p&gt;</code> | ปิดแท็ก p |
| [104](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:104) | <code>&lt;form</code> | สร้างฟอร์ม |
| [105](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:105) | <code>v-else</code> | แสดงบล็อกนี้เมื่อเงื่อนไข v-if ก่อนหน้าไม่ผ่าน |
| [106](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:106) | <code>@submit.prevent="checkCheckout"</code> | เรียก checkCheckout เมื่อส่งฟอร์ม และกันการส่งฟอร์มแบบโหลดหน้าใหม่ |
| [107](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:107) | <code>@input="clearPreview"</code> | กำหนดค่าข้อมูลในขั้นตอนนี้ Vue จะปรับหน้าจอเมื่อ state เปลี่ยน |
| [108](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:108) | <code>@change="clearPreview"</code> | เมื่อค่าช่องเปลี่ยนให้เรียก clearPreview |
| [109](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:109) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [110](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:110) | <code>&lt;label for="checkout-room"&gt;สัญญาที่ต้องการคืนห้อง&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [111](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:111) | <code>&lt;select id="checkout-room" v-model="rentalId" required&gt;</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [112](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:112) | <code>&lt;option value="" disabled&gt;เลือกห้องและผู้เช่า&lt;/option&gt;</code> | สร้างตัวเลือก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [113](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:113) | <code>&lt;option</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select |
| [114](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:114) | <code>v-for="rental in activeRentals"</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [115](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:115) | <code>:key="rental.id"</code> | กำหนดค่าข้อมูลในขั้นตอนนี้ Vue จะปรับหน้าจอเมื่อ state เปลี่ยน |
| [116](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:116) | <code>:value="rental.id"</code> | กำหนดค่าข้อมูลในขั้นตอนนี้ Vue จะปรับหน้าจอเมื่อ state เปลี่ยน |
| [117](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:117) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [118](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:118) | <code>#{{ rental.id }} · {{ rental.roomNumber }} — {{ rental.tenantName }}</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [119](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:119) | <code>&lt;/option&gt;</code> | ปิดแท็ก option ที่เปิดไว้ก่อนหน้า |
| [120](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:120) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [122](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:122) | <code>&lt;label for="return-date"&gt;วันที่คืนห้อง&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [123](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:123) | <code>&lt;input</code> | สร้างช่องกรอก |
| [124](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:124) | <code>id="return-date"</code> | ตั้ง id ของช่อง ให้ตรงกับ for ของ label ที่ต้องการเชื่อม |
| [125](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:125) | <code>v-model="returnDate"</code> | เชื่อมค่าช่องกรอกกับ returnDate แบบสองทาง |
| [126](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:126) | <code>type="date"</code> | กำหนดชนิดช่องเป็นวันที่ |
| [127](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:127) | <code>required</code> | บังคับกรอกหรือเลือกค่าก่อนส่งฟอร์ม |
| [128](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:128) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [130](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:130) | <code>&lt;button type="submit"&gt;ตรวจข้อมูลคืนห้อง&lt;/button&gt;</code> | สร้างbutton / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [131](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:131) | <code>&lt;/form&gt;</code> | ปิดแท็ก form ที่เปิดไว้ก่อนหน้า |
| [134](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:134) | <code>&lt;section v-if="preview" aria-labelledby="checkout-preview-title"&gt;</code> | สร้างส่วนเนื้อหา / แสดงเมื่อ preview |
| [135](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:135) | <code>&lt;h2 id="checkout-preview-title"&gt;ข้อมูลคืนห้องที่เลือก&lt;/h2&gt;</code> | สร้างหัวข้อรอง / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [136](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:136) | <code>&lt;dl&gt;</code> | สร้างรายการชื่อและค่า |
| [137](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:137) | <code>&lt;dt&gt;เลขห้อง&lt;/dt&gt;</code> | สร้างชื่อข้อมูล / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [138](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:138) | <code>&lt;dd&gt;{{ preview.roomNumber }}&lt;/dd&gt;</code> | สร้างค่าข้อมูล / แสดงค่าจาก  preview.roomNumber  |
| [140](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:140) | <code>&lt;dt&gt;ผู้เช่า&lt;/dt&gt;</code> | สร้างชื่อข้อมูล / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [141](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:141) | <code>&lt;dd&gt;{{ preview.tenantName }}&lt;/dd&gt;</code> | สร้างค่าข้อมูล / แสดงค่าจาก  preview.tenantName  |
| [143](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:143) | <code>&lt;dt&gt;วันที่คืนห้อง&lt;/dt&gt;</code> | สร้างชื่อข้อมูล / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [144](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:144) | <code>&lt;dd&gt;{{ preview.returnDate }}&lt;/dd&gt;</code> | สร้างค่าข้อมูล / แสดงค่าจาก  preview.returnDate  |
| [145](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:145) | <code>&lt;/dl&gt;</code> | ปิดแท็ก dl |
| [146](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:146) | <code>&lt;button type="button" @click="confirmCheckout"&gt;ยืนยันคืนห้องตัวอย่าง&lt;/button&gt;</code> | ยืนยันคืนห้องตัวอย่าง ตรวจซ้ำก่อนเปลี่ยนสถานะและรักษาประวัติ |
| [147](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:147) | <code>&lt;/section&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [148](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:148) | <code>&lt;section aria-labelledby="checkout-history-title"&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [149](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:149) | <code>&lt;h2 id="checkout-history-title"&gt;ประวัติการคืนห้องตัวอย่าง&lt;/h2&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [150](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:150) | <code>&lt;p v-if="!closedRentals.length"&gt;ยังไม่มีประวัติคืนห้อง&lt;/p&gt;</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [151](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:151) | <code>&lt;ul v-else&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [152](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:152) | <code>&lt;li v-for="rental in closedRentals" :key="rental.id"&gt;</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [153](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:153) | <code>สัญญา #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [154](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:154) | <code>· เริ่ม {{ rental.startDate }} · คืน {{ rental.returnDate }}</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [155](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:155) | <code>&lt;/li&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [156](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:156) | <code>&lt;/ul&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [157](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:157) | <code>&lt;/section&gt;</code> | ปิดแท็ก section ที่เปิดไว้ก่อนหน้า |
| [158](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:158) | <code>&lt;/main&gt;</code> | ปิดแท็ก main ที่เปิดไว้ก่อนหน้า |
| [159](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:159) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [161](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:161) | <code>&lt;style scoped&gt;</code> | เริ่ม CSS ในไฟล์เดียวกัน scoped จำกัดรูปแบบกับ element ของคอมโพเนนต์นี้ |
| [162](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:162) | <code>.checkout-page {</code> | เริ่มกฎ CSS สำหรับหน้าคืนห้อง |
| [164](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:164) | <code>max-width: 56rem;</code> | ความกว้างสูงสุด เปลี่ยนค่าถ้าต้องการให้หน้ากว้างขึ้น กำหนดเป็น 56rem |
| [165](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:165) | <code>margin-inline: auto;</code> | ระยะขอบซ้ายขวาตามทิศทางข้อความ auto ใช้จัดกึ่งกลาง กำหนดเป็น auto |
| [166](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:166) | <code>padding: 2rem 1rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 2rem 1rem |
| [167](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:167) | <code>font-family: system-ui, sans-serif;</code> | ชุดฟอนต์ ไล่ใช้ตามลำดับที่มีในเครื่อง กำหนดเป็น system-ui, sans-serif |
| [168](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:168) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [170](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:170) | <code>form {</code> | เริ่มกฎ CSS สำหรับฟอร์ม |
| [171](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:171) | <code>display: grid;</code> | รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น grid |
| [172](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:172) | <code>gap: 0.5rem;</code> | กำหนดระยะห่างระหว่างสมาชิก เป็น 0.5rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [173](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:173) | <code>max-width: 28rem;</code> | กำหนดความกว้างสูงสุด เป็น 28rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [174](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:174) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [176](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:176) | <code>input,</code> | เลือกช่องกรอก ใช้ CSS ร่วมกับ selector ถัดไป |
| [177](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:177) | <code>select,</code> | เลือกช่องเลือก ใช้ CSS ร่วมกับ selector ถัดไป |
| [178](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:178) | <code>button {</code> | เริ่มกฎ CSS สำหรับปุ่ม |
| [179](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:179) | <code>padding: 0.5rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem |
| [180](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:180) | <code>font: inherit;</code> | รูปแบบตัวอักษร inherit รับจาก element แม่ กำหนดเป็น inherit |
| [181](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:181) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [183](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:183) | <code>section {</code> | เริ่มกฎ CSS สำหรับส่วนเนื้อหา |
| [184](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:184) | <code>margin-top: 1.5rem;</code> | กำหนดระยะห่างภายนอกด้านบน เป็น 1.5rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [185](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:185) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [187](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:187) | <code>dt {</code> | เริ่มกฎ CSS สำหรับป้ายข้อมูล |
| [188](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:188) | <code>font-weight: bold;</code> | กำหนดความหนาตัวอักษร เป็น bold เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [189](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:189) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [191](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:191) | <code>dd {</code> | เริ่มกฎ CSS สำหรับค่าข้อมูล |
| [192](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:192) | <code>margin: 0 0 0.75rem;</code> | กำหนดระยะห่างภายนอก ตามลำดับบน ขวา ล่าง ซ้าย เมื่อระบุสี่ค่า เป็น 0 0 0.75rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [193](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:193) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [194](D:/Pro/dorm-management-v2/app/pages/checkouts.vue:194) | <code>&lt;/style&gt;</code> | จบ CSS ของหน้า |

## app/pages/index.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [2](D:/Pro/dorm-management-v2/app/pages/index.vue:2) | <code>&lt;template&gt;</code> | เริ่มส่วนแสดงผลของหน้าแรก |
| [3](D:/Pro/dorm-management-v2/app/pages/index.vue:3) | <code>&lt;main class="home-page"&gt;</code> | พื้นที่หลักของหน้า เชื่อม class home-page กับ CSS ด้านล่าง |
| [4](D:/Pro/dorm-management-v2/app/pages/index.vue:4) | <code>&lt;h1&gt;ระบบบริหารจัดการหอพัก&lt;/h1&gt;</code> | หัวข้อหลักของหน้าแรก |
| [5](D:/Pro/dorm-management-v2/app/pages/index.vue:5) | <code>&lt;p&gt;เลือกหน้าที่ต้องการใช้งาน&lt;/p&gt;</code> | คำแนะนำก่อนเลือกเมนู |
| [7](D:/Pro/dorm-management-v2/app/pages/index.vue:7) | <code>&lt;nav class="menu-grid" aria-label="เมนูจัดการหอพัก"&gt;</code> | รวมลิงก์เมนูใน grid พร้อมชื่อที่โปรแกรมอ่านหน้าจอใช้ |
| [9](D:/Pro/dorm-management-v2/app/pages/index.vue:9) | <code>&lt;NuxtLink class="menu-button" to="/room" aria-label="ไปหน้าห้องพัก"&gt;</code> | /room -> room.vue -> useRoomList.ts เพิ่ม/แก้ข้อมูลห้องร่วม |
| [10](D:/Pro/dorm-management-v2/app/pages/index.vue:10) | <code>&lt;strong&gt;ห้องพัก&lt;/strong&gt;&lt;span&gt;เพิ่ม แก้ไข ค้นหา และดูสถานะห้อง&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [11](D:/Pro/dorm-management-v2/app/pages/index.vue:11) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [13](D:/Pro/dorm-management-v2/app/pages/index.vue:13) | <code>&lt;NuxtLink class="menu-button" to="/bookings" aria-label="ไปหน้าการจอง"&gt;</code> | /bookings -> bookings.vue ใช้ห้องและรายการจองจาก useDormDemo.ts |
| [14](D:/Pro/dorm-management-v2/app/pages/index.vue:14) | <code>&lt;strong&gt;การจอง&lt;/strong&gt;&lt;span&gt;จองห้องว่างและดูรายการจอง&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [15](D:/Pro/dorm-management-v2/app/pages/index.vue:15) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [17](D:/Pro/dorm-management-v2/app/pages/index.vue:17) | <code>&lt;NuxtLink class="menu-button" to="/rentals" aria-label="ไปหน้าสัญญาเช่า"&gt;</code> | /rentals -> rentals.vue เชื่อมรายการจองกับสัญญาและสถานะห้อง |
| [18](D:/Pro/dorm-management-v2/app/pages/index.vue:18) | <code>&lt;strong&gt;สัญญาเช่า&lt;/strong&gt;&lt;span&gt;สร้างสัญญาจากจองหรือกรอกโดยตรง&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [19](D:/Pro/dorm-management-v2/app/pages/index.vue:19) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [21](D:/Pro/dorm-management-v2/app/pages/index.vue:21) | <code>&lt;NuxtLink class="menu-button" to="/checkouts" aria-label="ไปหน้าคืนห้อง"&gt;</code> | /checkouts -> checkouts.vue ปิดสัญญาตัวอย่างและคืนห้องให้เช่ารอบใหม่ |
| [22](D:/Pro/dorm-management-v2/app/pages/index.vue:22) | <code>&lt;strong&gt;คืนห้อง&lt;/strong&gt;&lt;span&gt;คืนห้องตัวอย่างและดูประวัติ&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [23](D:/Pro/dorm-management-v2/app/pages/index.vue:23) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [25](D:/Pro/dorm-management-v2/app/pages/index.vue:25) | <code>&lt;NuxtLink class="menu-button" to="/billing" aria-label="ไปหน้าออกบิลและรับชำระ"&gt;</code> | /billing -> billing.vue -> useDemoBilling.ts ออกบิล ตรวจสลิป และรับเงินตัวอย่าง |
| [26](D:/Pro/dorm-management-v2/app/pages/index.vue:26) | <code>&lt;strong&gt;ออกบิลและรับชำระ&lt;/strong&gt;&lt;span&gt;ค่าน้ำไฟ รับชำระ และเอกสารตัวอย่าง&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [27](D:/Pro/dorm-management-v2/app/pages/index.vue:27) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [29](D:/Pro/dorm-management-v2/app/pages/index.vue:29) | <code>&lt;NuxtLink class="menu-button" to="/expenses" aria-label="ไปหน้ารายจ่าย"&gt;</code> | /expenses -> expenses.vue -> useDemoExpenses.ts บันทึกรายการรออนุมัติ |
| [30](D:/Pro/dorm-management-v2/app/pages/index.vue:30) | <code>&lt;strong&gt;รายจ่าย&lt;/strong&gt;&lt;span&gt;เพิ่มรายจ่าย แนบหลักฐาน และดูประวัติ&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [31](D:/Pro/dorm-management-v2/app/pages/index.vue:31) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [33](D:/Pro/dorm-management-v2/app/pages/index.vue:33) | <code>&lt;NuxtLink class="menu-button" to="/approvals" aria-label="ไปหน้าอนุมัติรายจ่าย"&gt;</code> | /approvals -> approvals.vue ใช้ state รายจ่ายชุดเดียวกับ /expenses |
| [34](D:/Pro/dorm-management-v2/app/pages/index.vue:34) | <code>&lt;strong&gt;อนุมัติรายจ่าย&lt;/strong&gt;&lt;span&gt;ตรวจหลักฐาน อนุมัติ หรือไม่อนุมัติ&lt;/span&gt;</code> | ชื่อปุ่มอยู่ใน strong คำอธิบายอยู่ใน span เปลี่ยนข้อความได้ที่นี่ |
| [35](D:/Pro/dorm-management-v2/app/pages/index.vue:35) | <code>&lt;/NuxtLink&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [36](D:/Pro/dorm-management-v2/app/pages/index.vue:36) | <code>&lt;/nav&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [37](D:/Pro/dorm-management-v2/app/pages/index.vue:37) | <code>&lt;/main&gt;</code> | ปิดกลุ่ม HTML หรือคอมโพเนนต์ที่เปิดไว้ด้านบน |
| [38](D:/Pro/dorm-management-v2/app/pages/index.vue:38) | <code>&lt;/template&gt;</code> | จบส่วนแสดงผล |
| [40](D:/Pro/dorm-management-v2/app/pages/index.vue:40) | <code>&lt;style scoped&gt;</code> | เริ่ม CSS ที่จำกัดขอบเขตเฉพาะหน้าแรก |
| [42](D:/Pro/dorm-management-v2/app/pages/index.vue:42) | <code>.home-page { max-width: 64rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [43](D:/Pro/dorm-management-v2/app/pages/index.vue:43) | <code>h1 { line-height: 1.65; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [45](D:/Pro/dorm-management-v2/app/pages/index.vue:45) | <code>.menu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1rem; margin-top: 1.5rem; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [46](D:/Pro/dorm-management-v2/app/pages/index.vue:46) | <code>.menu-button { display: grid; gap: .5rem; padding: 1.25rem; border: 1px solid #cbd5e1; border-radius: .75rem; background: #f8fafc; color: #1e40af; text-decoration: none; transition: background-color 150ms, border-color 150ms; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [47](D:/Pro/dorm-management-v2/app/pages/index.vue:47) | <code>.menu-button strong { font-size: 1.1rem; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [48](D:/Pro/dorm-management-v2/app/pages/index.vue:48) | <code>.menu-button span { color: #475569; line-height: 1.6; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [49](D:/Pro/dorm-management-v2/app/pages/index.vue:49) | <code>.menu-button:hover { background: #eff6ff; border-color: #2563eb; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [50](D:/Pro/dorm-management-v2/app/pages/index.vue:50) | <code>.menu-button:active { transform: scale(.98); }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [51](D:/Pro/dorm-management-v2/app/pages/index.vue:51) | <code>.menu-button:focus-visible { outline: 3px solid #2563eb; outline-offset: 3px; }</code> | กำหนดรูปแบบหน้า/ปุ่มจาก selector ด้านซ้าย; ค่าที่ปรับได้คือความกว้าง ช่องไฟ สี และกรอบโฟกัส |
| [52](D:/Pro/dorm-management-v2/app/pages/index.vue:52) | <code>&lt;/style&gt;</code> | จบส่วน CSS ของหน้าแรก |


## app/pages/rentals.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [3](D:/Pro/dorm-management-v2/app/pages/rentals.vue:3) | <code>&lt;script setup lang="ts"&gt;</code> | เริ่ม TypeScript แบบ script setup ตัวแปรและฟังก์ชันด้านในใช้กับ template ได้โดยตรง |
| [5](D:/Pro/dorm-management-v2/app/pages/rentals.vue:5) | <code>import { computed, ref } from 'vue'</code> | นำเข้า computed สำหรับค่าที่คำนวณตามข้อมูล และ ref สำหรับค่าที่ Vue ติดตามการเปลี่ยนแปลง |
| [6](D:/Pro/dorm-management-v2/app/pages/rentals.vue:6) | <code>import { useDormDemo, type Rental } from '~/composables/useDormDemo'</code> | นำเข้าฟังก์ชันข้อมูลร่วมและ type ของสัญญาเพื่อกำหนดรูปแบบฟอร์ม |
| [9](D:/Pro/dorm-management-v2/app/pages/rentals.vue:9) | <code>function emptyForm(): Pick&lt;Rental, 'roomNumber' &#124; 'tenantName' &#124; 'startDate'&gt; {</code> | เลือกเฉพาะฟิลด์ฟอร์มจาก type ส่วน ID และสถานะสร้างเมื่อบันทึก |
| [10](D:/Pro/dorm-management-v2/app/pages/rentals.vue:10) | <code>return {</code> | เริ่ม object ที่ฟังก์ชันนี้คืนให้ผู้เรียก ใช้ใน emptyForm หรือ composable ตามตำแหน่ง |
| [11](D:/Pro/dorm-management-v2/app/pages/rentals.vue:11) | <code>roomNumber: '',</code> | ตั้งเลขห้องในฟอร์มเป็นข้อความว่าง |
| [12](D:/Pro/dorm-management-v2/app/pages/rentals.vue:12) | <code>tenantName: '',</code> | ตั้งชื่อผู้เช่าในฟอร์มเป็นข้อความว่าง |
| [13](D:/Pro/dorm-management-v2/app/pages/rentals.vue:13) | <code>startDate: ''</code> | ตั้งวันเริ่มสัญญาในฟอร์มเป็นข้อความว่าง |
| [14](D:/Pro/dorm-management-v2/app/pages/rentals.vue:14) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [15](D:/Pro/dorm-management-v2/app/pages/rentals.vue:15) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [17](D:/Pro/dorm-management-v2/app/pages/rentals.vue:17) | <code>const { rooms, rentals, activeBookings, activeRentals, closedRentals, demoRooms } = useDormDemo()</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [20](D:/Pro/dorm-management-v2/app/pages/rentals.vue:20) | <code>const mode = ref&lt;'booking' &#124; 'direct'&gt;('booking')</code> | เก็บวิธีสร้างสัญญา ค่าเริ่มต้นเลือกจากการจอง |
| [21](D:/Pro/dorm-management-v2/app/pages/rentals.vue:21) | <code>const selectedRoom = ref('')</code> | เก็บเลขห้องของรายการจองที่เลือก |
| [22](D:/Pro/dorm-management-v2/app/pages/rentals.vue:22) | <code>const form = ref(emptyForm())</code> | สร้างข้อมูลฟอร์ม reactive จากค่าเริ่มต้น Vue ติดตามการเปลี่ยน field ภายในให้ |
| [23](D:/Pro/dorm-management-v2/app/pages/rentals.vue:23) | <code>const errorMessage = ref('')</code> | เก็บข้อความข้อผิดพลาด เริ่มต้นไม่แสดงข้อความ |
| [27](D:/Pro/dorm-management-v2/app/pages/rentals.vue:27) | <code>const pendingBookings = computed(() =&gt;</code> | คำนวณรายการจองที่ห้องยังว่างและไม่มีสัญญา |
| [28](D:/Pro/dorm-management-v2/app/pages/rentals.vue:28) | <code>activeBookings.value.filter(booking =&gt;</code> | อ่านเฉพาะจองที่ยังไม่ทำสัญญา ประวัติจองที่แปลงแล้วไม่กันห้อง |
| [29](D:/Pro/dorm-management-v2/app/pages/rentals.vue:29) | <code>demoRooms.value.includes(booking.roomNumber)</code> | ห้องในรายการจองต้องยังอยู่ในรายชื่อห้องว่าง |
| [30](D:/Pro/dorm-management-v2/app/pages/rentals.vue:30) | <code>&amp;&amp; !activeRentals.value.some(rental =&gt;</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [31](D:/Pro/dorm-management-v2/app/pages/rentals.vue:31) | <code>rental.roomNumber === booking.roomNumber,</code> | เลขห้องในสัญญาตรงกับการจอง ถ้าพบจะกรองการจองนั้นออก |
| [32](D:/Pro/dorm-management-v2/app/pages/rentals.vue:32) | <code>),</code> | จบการเรียกฟังก์ชันภายใน แล้วคั่น argument ของฟังก์ชันที่ครอบอยู่ |
| [33](D:/Pro/dorm-management-v2/app/pages/rentals.vue:33) | <code>),</code> | จบการเรียกฟังก์ชันภายใน แล้วคั่น argument ของฟังก์ชันที่ครอบอยู่ |
| [34](D:/Pro/dorm-management-v2/app/pages/rentals.vue:34) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [38](D:/Pro/dorm-management-v2/app/pages/rentals.vue:38) | <code>const directRooms = computed(() =&gt;</code> | คำนวณห้องว่างที่ไม่มีจองหรือสัญญาสำหรับกรอกตรง |
| [39](D:/Pro/dorm-management-v2/app/pages/rentals.vue:39) | <code>demoRooms.value.filter(roomNumber =&gt;</code> | อ่าน array เลขห้องว่างผ่าน .value แล้วกรองห้องที่ถูกใช้งานในจอง/สัญญา |
| [40](D:/Pro/dorm-management-v2/app/pages/rentals.vue:40) | <code>!activeBookings.value.some(booking =&gt;</code> | อ่านเฉพาะจองที่ยังไม่ทำสัญญา ประวัติจองที่แปลงแล้วไม่กันห้อง |
| [41](D:/Pro/dorm-management-v2/app/pages/rentals.vue:41) | <code>booking.roomNumber === roomNumber,</code> | เลขห้องในรายการจองตรงกับเลขห้องที่กำลังพิจารณา |
| [42](D:/Pro/dorm-management-v2/app/pages/rentals.vue:42) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [43](D:/Pro/dorm-management-v2/app/pages/rentals.vue:43) | <code>&amp;&amp; !activeRentals.value.some(rental =&gt;</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [44](D:/Pro/dorm-management-v2/app/pages/rentals.vue:44) | <code>rental.roomNumber === roomNumber,</code> | เลขห้องในสัญญาตรงกับเลขห้องที่กำลังพิจารณา |
| [45](D:/Pro/dorm-management-v2/app/pages/rentals.vue:45) | <code>),</code> | จบการเรียกฟังก์ชันภายใน แล้วคั่น argument ของฟังก์ชันที่ครอบอยู่ |
| [46](D:/Pro/dorm-management-v2/app/pages/rentals.vue:46) | <code>),</code> | จบการเรียกฟังก์ชันภายใน แล้วคั่น argument ของฟังก์ชันที่ครอบอยู่ |
| [47](D:/Pro/dorm-management-v2/app/pages/rentals.vue:47) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [50](D:/Pro/dorm-management-v2/app/pages/rentals.vue:50) | <code>function resetForm() {</code> | ฟังก์ชันล้างฟอร์มและโหมดแก้ไข เรียกเมื่อยกเลิกหรือบันทึกสำเร็จ |
| [51](D:/Pro/dorm-management-v2/app/pages/rentals.vue:51) | <code>selectedRoom.value = ''</code> | ล้างตัวเลือกรายการจอง |
| [52](D:/Pro/dorm-management-v2/app/pages/rentals.vue:52) | <code>form.value = emptyForm()</code> | แทนข้อมูลฟอร์มด้วย object เริ่มต้นใหม่ ช่องที่ใช้ v-model จึงถูกล้าง |
| [53](D:/Pro/dorm-management-v2/app/pages/rentals.vue:53) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [54](D:/Pro/dorm-management-v2/app/pages/rentals.vue:54) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [57](D:/Pro/dorm-management-v2/app/pages/rentals.vue:57) | <code>function fillFromBooking() {</code> | เริ่มฟังก์ชันคัดลอกเลขห้อง ชื่อ และวันที่จองลงฟอร์ม |
| [58](D:/Pro/dorm-management-v2/app/pages/rentals.vue:58) | <code>const booking = pendingBookings.value.find(item =&gt;</code> | เริ่มค้นหารายการจองที่เลือกเพื่อคัดลอกลงฟอร์มสัญญา |
| [59](D:/Pro/dorm-management-v2/app/pages/rentals.vue:59) | <code>item.roomNumber === selectedRoom.value,</code> | เลขห้องในรายการจองต้องตรงกับที่เลือกใน select |
| [60](D:/Pro/dorm-management-v2/app/pages/rentals.vue:60) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [61](D:/Pro/dorm-management-v2/app/pages/rentals.vue:61) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [62](D:/Pro/dorm-management-v2/app/pages/rentals.vue:62) | <code>if (!booking) {</code> | เมื่อไม่พบรายการจอง ให้ล้างฟอร์มและหยุดตามบล็อกนี้ |
| [63](D:/Pro/dorm-management-v2/app/pages/rentals.vue:63) | <code>form.value = emptyForm()</code> | แทนข้อมูลฟอร์มด้วย object เริ่มต้นใหม่ ช่องที่ใช้ v-model จึงถูกล้าง |
| [64](D:/Pro/dorm-management-v2/app/pages/rentals.vue:64) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [65](D:/Pro/dorm-management-v2/app/pages/rentals.vue:65) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [66](D:/Pro/dorm-management-v2/app/pages/rentals.vue:66) | <code>form.value = {</code> | แทนข้อมูลฟอร์มด้วย object ใหม่ |
| [67](D:/Pro/dorm-management-v2/app/pages/rentals.vue:67) | <code>roomNumber: booking.roomNumber,</code> | นำเลขห้องจากการจองมาเติมฟอร์มสัญญา |
| [68](D:/Pro/dorm-management-v2/app/pages/rentals.vue:68) | <code>tenantName: booking.guestName,</code> | นำชื่อผู้จองมาเติมเป็นชื่อผู้เช่าในฟอร์ม |
| [69](D:/Pro/dorm-management-v2/app/pages/rentals.vue:69) | <code>startDate: booking.moveInDate</code> | นำวันที่เข้าพักของการจองมาเป็นค่าเริ่มต้นวันเริ่มสัญญา |
| [70](D:/Pro/dorm-management-v2/app/pages/rentals.vue:70) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [71](D:/Pro/dorm-management-v2/app/pages/rentals.vue:71) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [72](D:/Pro/dorm-management-v2/app/pages/rentals.vue:72) | <code>function addRental() {</code> | เริ่มตรวจและเพิ่มสัญญาเมื่อส่งฟอร์ม |
| [73](D:/Pro/dorm-management-v2/app/pages/rentals.vue:73) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [74](D:/Pro/dorm-management-v2/app/pages/rentals.vue:74) | <code>const { roomNumber, startDate } = form.value</code> | แยกเลขห้องกับวันเริ่มสัญญาจากค่าฟอร์มปัจจุบัน |
| [75](D:/Pro/dorm-management-v2/app/pages/rentals.vue:75) | <code>const tenantName = form.value.tenantName.trim()</code> | อ่านชื่อผู้เช่าและตัดช่องว่างหัวท้าย |
| [78](D:/Pro/dorm-management-v2/app/pages/rentals.vue:78) | <code>const allowed = mode.value === 'booking'</code> | เริ่มเงื่อนไขเลือกระหว่างตรวจจากการจองกับตรวจห้องกรอกตรง |
| [79](D:/Pro/dorm-management-v2/app/pages/rentals.vue:79) | <code>? pendingBookings.value.some(booking =&gt;</code> | ถ้าเป็นโหมดจอง ต้องมีรายการที่ผ่านเงื่อนไขต่อไปนี้ |
| [80](D:/Pro/dorm-management-v2/app/pages/rentals.vue:80) | <code>booking.roomNumber === selectedRoom.value</code> | เลขห้องของการจองต้องตรงกับตัวเลือกรายการจอง |
| [81](D:/Pro/dorm-management-v2/app/pages/rentals.vue:81) | <code>&amp;&amp; booking.roomNumber === roomNumber,</code> | และเลขห้องที่กำลังบันทึกต้องตรงกับการจองด้วย |
| [82](D:/Pro/dorm-management-v2/app/pages/rentals.vue:82) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [83](D:/Pro/dorm-management-v2/app/pages/rentals.vue:83) | <code>: directRooms.value.includes(roomNumber)</code> | ถ้าเป็นโหมดกรอกตรง เลขห้องต้องอยู่ในรายการห้องที่สร้างสัญญาโดยตรงได้ |
| [86](D:/Pro/dorm-management-v2/app/pages/rentals.vue:86) | <code>const room = rooms.value.find(item =&gt; item.number === roomNumber)</code> | หาห้องจริงในรายการร่วมเพื่อเปลี่ยนสถานะหลังสร้างสัญญา |
| [89](D:/Pro/dorm-management-v2/app/pages/rentals.vue:89) | <code>if (!room &#124;&#124; !allowed &#124;&#124; !tenantName &#124;&#124; !startDate) {</code> | ปฏิเสธถ้าไม่มีห้อง ไม่ผ่านเงื่อนไข หรือชื่อ/วันที่ว่าง |
| [90](D:/Pro/dorm-management-v2/app/pages/rentals.vue:90) | <code>errorMessage.value = 'กรุณาเลือกห้องและกรอกข้อมูลให้ครบ'</code> | กำหนดข้อความแจ้งข้อผิดพลาด แก้ข้อความในเครื่องหมายคำพูดเพื่อเปลี่ยนคำเตือน |
| [91](D:/Pro/dorm-management-v2/app/pages/rentals.vue:91) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [92](D:/Pro/dorm-management-v2/app/pages/rentals.vue:92) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [94](D:/Pro/dorm-management-v2/app/pages/rentals.vue:94) | <code>if (closedRentals.value.some(rental =&gt;</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [95](D:/Pro/dorm-management-v2/app/pages/rentals.vue:95) | <code>rental.roomId === room.id &amp;&amp; rental.returnDate &amp;&amp; startDate &lt; rental.returnDate,</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [96](D:/Pro/dorm-management-v2/app/pages/rentals.vue:96) | <code>)) {</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [97](D:/Pro/dorm-management-v2/app/pages/rentals.vue:97) | <code>errorMessage.value = 'วันเริ่มสัญญาใหม่ต้องไม่ก่อนวันคืนห้องของสัญญาเดิม'</code> | แสดงเหตุที่ตรวจไม่ผ่านและหยุดก่อนเปลี่ยนข้อมูล |
| [98](D:/Pro/dorm-management-v2/app/pages/rentals.vue:98) | <code>return</code> | ส่งผลลัพธ์กลับ หรือหยุดฟังก์ชันก่อนบันทึกเมื่อข้อมูลไม่ผ่าน |
| [99](D:/Pro/dorm-management-v2/app/pages/rentals.vue:99) | <code>}</code> | จบบล็อกหรือการเรียกฟังก์ชันที่เปิดไว้ด้านบน |
| [102](D:/Pro/dorm-management-v2/app/pages/rentals.vue:102) | <code>const sourceBooking = mode.value === 'booking'</code> | รายการจองต้นทางที่นำไปสร้างสัญญา เก็บ ID สัญญากลับไว้เป็นประวัติ |
| [103](D:/Pro/dorm-management-v2/app/pages/rentals.vue:103) | <code>? pendingBookings.value.find(item =&gt; item.roomId === room.id)</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [104](D:/Pro/dorm-management-v2/app/pages/rentals.vue:104) | <code>: undefined</code> | ส่วนของคำสั่งหรือข้อมูลที่ต่อจากบรรทัดก่อนหน้า ให้พิจารณาทั้งบล็อกด้วย |
| [105](D:/Pro/dorm-management-v2/app/pages/rentals.vue:105) | <code>const id = Math.max(0, ...rentals.value.map(rental =&gt; rental.id)) + 1</code> | ID ไม่ซ้ำของรายการ เก็บประวัติเดิมไว้จึงไม่ใช้ ID สัญญาซ้ำ |
| [106](D:/Pro/dorm-management-v2/app/pages/rentals.vue:106) | <code>rentals.value.push({</code> | เริ่มสร้าง object เพื่อเพิ่มสัญญาท้าย state ร่วม |
| [107](D:/Pro/dorm-management-v2/app/pages/rentals.vue:107) | <code>monthlyRent: room.rent,</code> | บันทึกค่าเช่าปัจจุบันของห้องเป็นสำเนาในสัญญา |
| [108](D:/Pro/dorm-management-v2/app/pages/rentals.vue:108) | <code>id,</code> | ID ไม่ซ้ำของรายการ เก็บประวัติเดิมไว้จึงไม่ใช้ ID สัญญาซ้ำ |
| [109](D:/Pro/dorm-management-v2/app/pages/rentals.vue:109) | <code>roomId: room.id,</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [110](D:/Pro/dorm-management-v2/app/pages/rentals.vue:110) | <code>status: 'ACTIVE',</code> | สถานะ ACTIVE คือสัญญาปัจจุบัน CLOSED คือคืนห้องแล้ว |
| [111](D:/Pro/dorm-management-v2/app/pages/rentals.vue:111) | <code>returnDate: null,</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [112](D:/Pro/dorm-management-v2/app/pages/rentals.vue:112) | <code>roomNumber,</code> | ใช้ค่า roomNumber ที่อ่านจากฟอร์มเป็น field ชื่อเดียวกันใน object |
| [113](D:/Pro/dorm-management-v2/app/pages/rentals.vue:113) | <code>tenantName,</code> | ใช้ชื่อผู้เช่าที่ตัดช่องว่างแล้วเป็น field tenantName ของสัญญา |
| [114](D:/Pro/dorm-management-v2/app/pages/rentals.vue:114) | <code>startDate</code> | ใช้วันเริ่มสัญญาจากฟอร์มเป็น field startDate ของสัญญา |
| [115](D:/Pro/dorm-management-v2/app/pages/rentals.vue:115) | <code>})</code> | ปิด object และจบการเรียกฟังก์ชันที่เปิดไว้ |
| [118](D:/Pro/dorm-management-v2/app/pages/rentals.vue:118) | <code>room.status = 'OCCUPIED'</code> | เปลี่ยนห้องร่วมเป็นมีผู้เช่าหลังบันทึกสัญญา ตารางและตัวกรองจึงอัปเดตตาม |
| [119](D:/Pro/dorm-management-v2/app/pages/rentals.vue:119) | <code>if (sourceBooking) sourceBooking.rentalId = id</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [120](D:/Pro/dorm-management-v2/app/pages/rentals.vue:120) | <code>resetForm()</code> | เรียกฟังก์ชันล้างฟอร์มและข้อความเก่าก่อนทำขั้นตอนต่อไป |
| [121](D:/Pro/dorm-management-v2/app/pages/rentals.vue:121) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [124](D:/Pro/dorm-management-v2/app/pages/rentals.vue:124) | <code>&lt;/script&gt;</code> | จบส่วน TypeScript ของหน้า |
| [126](D:/Pro/dorm-management-v2/app/pages/rentals.vue:126) | <code>&lt;template&gt;</code> | เริ่มโครง HTML ที่ Vue จะนำไปแสดง ถ้าอยู่ภายในฟอร์ม template ใช้รวมหลาย element โดยไม่สร้างกล่อง DOM เพิ่ม |
| [127](D:/Pro/dorm-management-v2/app/pages/rentals.vue:127) | <code>&lt;main class="rental-page"&gt;</code> | สร้างเนื้อหาหลัก / ใช้คลาส rental-page |
| [128](D:/Pro/dorm-management-v2/app/pages/rentals.vue:128) | <code>&lt;NuxtLink to="/"&gt;กลับหน้าแรก&lt;/NuxtLink&gt;</code> | สร้างลิงก์ภายในแอปไป / เปลี่ยน to ถ้าต้องการปลายทางอื่น และเปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อเมนู |
| [129](D:/Pro/dorm-management-v2/app/pages/rentals.vue:129) | <code>&lt;h1&gt;สัญญาเช่า&lt;/h1&gt;</code> | แสดงหัวข้อหลัก เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ |
| [131](D:/Pro/dorm-management-v2/app/pages/rentals.vue:131) | <code>&lt;form @submit.prevent="addRental"&gt;</code> | สร้างฟอร์ม / submit เรียก addRental |
| [133](D:/Pro/dorm-management-v2/app/pages/rentals.vue:133) | <code>&lt;label for="rental-mode"&gt;วิธีสร้างสัญญา&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [134](D:/Pro/dorm-management-v2/app/pages/rentals.vue:134) | <code>&lt;select id="rental-mode" v-model="mode" @change="resetForm"&gt;</code> | สร้างช่องเลือก / เชื่อมสองทางกับ mode / เปลี่ยนค่าแล้วเรียก resetForm |
| [135](D:/Pro/dorm-management-v2/app/pages/rentals.vue:135) | <code>&lt;option value="booking"&gt;สร้างจากรายการจอง&lt;/option&gt;</code> | สร้างตัวเลือก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [136](D:/Pro/dorm-management-v2/app/pages/rentals.vue:136) | <code>&lt;option value="direct"&gt;กรอกสัญญาโดยตรง&lt;/option&gt;</code> | สร้างตัวเลือก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [137](D:/Pro/dorm-management-v2/app/pages/rentals.vue:137) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [140](D:/Pro/dorm-management-v2/app/pages/rentals.vue:140) | <code>&lt;template v-if="mode === 'booking'"&gt;</code> | สร้างกลุ่ม template / แสดงเมื่อ mode === 'booking' |
| [141](D:/Pro/dorm-management-v2/app/pages/rentals.vue:141) | <code>&lt;label for="booking-room"&gt;รายการจอง&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [142](D:/Pro/dorm-management-v2/app/pages/rentals.vue:142) | <code>&lt;select</code> | สร้างช่องเลือก |
| [143](D:/Pro/dorm-management-v2/app/pages/rentals.vue:143) | <code>id="booking-room"</code> | ตั้ง id ของช่อง ให้ตรงกับ for ของ label ที่ต้องการเชื่อม |
| [144](D:/Pro/dorm-management-v2/app/pages/rentals.vue:144) | <code>v-model="selectedRoom"</code> | เชื่อมค่าช่องกรอกกับ selectedRoom แบบสองทาง |
| [145](D:/Pro/dorm-management-v2/app/pages/rentals.vue:145) | <code>required</code> | บังคับกรอกหรือเลือกค่าก่อนส่งฟอร์ม |
| [146](D:/Pro/dorm-management-v2/app/pages/rentals.vue:146) | <code>@change="fillFromBooking"</code> | เมื่อค่าช่องเปลี่ยนให้เรียก fillFromBooking |
| [147](D:/Pro/dorm-management-v2/app/pages/rentals.vue:147) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [148](D:/Pro/dorm-management-v2/app/pages/rentals.vue:148) | <code>&lt;option value="" disabled&gt;เลือกรายการจอง&lt;/option&gt;</code> | สร้างตัวเลือก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [149](D:/Pro/dorm-management-v2/app/pages/rentals.vue:149) | <code>&lt;option</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select |
| [150](D:/Pro/dorm-management-v2/app/pages/rentals.vue:150) | <code>v-for="booking in pendingBookings"</code> | วน booking in pendingBookings เพื่อสร้างรายการตามข้อมูล |
| [151](D:/Pro/dorm-management-v2/app/pages/rentals.vue:151) | <code>:key="booking.roomNumber"</code> | ใช้ booking.roomNumber เป็น key ให้ Vue แยกแต่ละรายการ |
| [152](D:/Pro/dorm-management-v2/app/pages/rentals.vue:152) | <code>:value="booking.roomNumber"</code> | กำหนดค่าตัวเลือกเป็น booking.roomNumber เมื่อเลือกจะเข้า v-model |
| [153](D:/Pro/dorm-management-v2/app/pages/rentals.vue:153) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [154](D:/Pro/dorm-management-v2/app/pages/rentals.vue:154) | <code>{{ booking.roomNumber }} — {{ booking.guestName }}</code> | ข้อความที่แสดงใน template โดย {{ }} แทนค่าตัวแปร |
| [155](D:/Pro/dorm-management-v2/app/pages/rentals.vue:155) | <code>&lt;/option&gt;</code> | ปิดแท็ก option ที่เปิดไว้ก่อนหน้า |
| [156](D:/Pro/dorm-management-v2/app/pages/rentals.vue:156) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [158](D:/Pro/dorm-management-v2/app/pages/rentals.vue:158) | <code>&lt;p v-if="!pendingBookings.length"&gt;</code> | สร้างย่อหน้า / แสดงเมื่อ !pendingBookings.length |
| [159](D:/Pro/dorm-management-v2/app/pages/rentals.vue:159) | <code>ยังไม่มีรายการจองที่รอทำสัญญา</code> | ข้อความที่แสดงใน template เปลี่ยนข้อความนี้เพื่อเปลี่ยนคำอธิบาย |
| [160](D:/Pro/dorm-management-v2/app/pages/rentals.vue:160) | <code>&lt;/p&gt;</code> | ปิดแท็ก p |
| [161](D:/Pro/dorm-management-v2/app/pages/rentals.vue:161) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [164](D:/Pro/dorm-management-v2/app/pages/rentals.vue:164) | <code>&lt;template v-else&gt;</code> | สร้างกลุ่ม template |
| [165](D:/Pro/dorm-management-v2/app/pages/rentals.vue:165) | <code>&lt;label for="rental-room"&gt;ห้องว่าง&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [166](D:/Pro/dorm-management-v2/app/pages/rentals.vue:166) | <code>&lt;select id="rental-room" v-model="form.roomNumber" required&gt;</code> | สร้างช่องเลือก / เชื่อมสองทางกับ form.roomNumber / บังคับกรอกก่อนส่งฟอร์ม |
| [167](D:/Pro/dorm-management-v2/app/pages/rentals.vue:167) | <code>&lt;option value="" disabled&gt;เลือกห้อง&lt;/option&gt;</code> | สร้างตัวเลือก ค่าว่างสำหรับแสดงคำชวนเลือก และ disabled กันเลือกกลับไปเป็นค่าจริง |
| [168](D:/Pro/dorm-management-v2/app/pages/rentals.vue:168) | <code>&lt;option</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select |
| [169](D:/Pro/dorm-management-v2/app/pages/rentals.vue:169) | <code>v-for="roomNumber in directRooms"</code> | วน roomNumber in directRooms เพื่อสร้างรายการตามข้อมูล |
| [170](D:/Pro/dorm-management-v2/app/pages/rentals.vue:170) | <code>:key="roomNumber"</code> | ให้ Vue แยกแต่ละรายการด้วย key ที่ไม่ซ้ำ เพื่ออัปเดต DOM ถูกแถวเมื่อข้อมูลเปลี่ยน |
| [171](D:/Pro/dorm-management-v2/app/pages/rentals.vue:171) | <code>:value="roomNumber"</code> | ผูกค่า option กับตัวแปรในเครื่องหมายคำพูด เมื่อเลือก option ค่านี้จะเข้า v-model |
| [172](D:/Pro/dorm-management-v2/app/pages/rentals.vue:172) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [173](D:/Pro/dorm-management-v2/app/pages/rentals.vue:173) | <code>{{ roomNumber }}</code> | นำค่าตัวแปรระหว่าง {{ }} มาแสดงเป็นข้อความ ใน template ไม่ต้องเขียน .value ของ ref |
| [174](D:/Pro/dorm-management-v2/app/pages/rentals.vue:174) | <code>&lt;/option&gt;</code> | ปิดแท็ก option ที่เปิดไว้ก่อนหน้า |
| [175](D:/Pro/dorm-management-v2/app/pages/rentals.vue:175) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [177](D:/Pro/dorm-management-v2/app/pages/rentals.vue:177) | <code>&lt;p v-if="!directRooms.length"&gt;</code> | สร้างย่อหน้า / แสดงเมื่อ !directRooms.length |
| [178](D:/Pro/dorm-management-v2/app/pages/rentals.vue:178) | <code>ไม่มีห้องว่างสำหรับทำสัญญาโดยตรง</code> | ข้อความที่แสดงใน template เปลี่ยนข้อความนี้เพื่อเปลี่ยนคำอธิบาย |
| [179](D:/Pro/dorm-management-v2/app/pages/rentals.vue:179) | <code>&lt;/p&gt;</code> | ปิดแท็ก p |
| [180](D:/Pro/dorm-management-v2/app/pages/rentals.vue:180) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [183](D:/Pro/dorm-management-v2/app/pages/rentals.vue:183) | <code>&lt;label for="tenant-name"&gt;ชื่อผู้เช่า&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [184](D:/Pro/dorm-management-v2/app/pages/rentals.vue:184) | <code>&lt;input id="tenant-name" v-model="form.tenantName" required&gt;</code> | สร้างช่องกรอก / เชื่อมสองทางกับ form.tenantName / บังคับกรอกก่อนส่งฟอร์ม |
| [186](D:/Pro/dorm-management-v2/app/pages/rentals.vue:186) | <code>&lt;label for="rental-start"&gt;วันเริ่มสัญญา&lt;/label&gt;</code> | สร้างป้ายช่องกรอก / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [187](D:/Pro/dorm-management-v2/app/pages/rentals.vue:187) | <code>&lt;input</code> | สร้างช่องกรอก |
| [188](D:/Pro/dorm-management-v2/app/pages/rentals.vue:188) | <code>id="rental-start"</code> | ตั้ง id ของช่อง ให้ตรงกับ for ของ label ที่ต้องการเชื่อม |
| [189](D:/Pro/dorm-management-v2/app/pages/rentals.vue:189) | <code>v-model="form.startDate"</code> | เชื่อมค่าช่องกรอกกับ form.startDate แบบสองทาง |
| [190](D:/Pro/dorm-management-v2/app/pages/rentals.vue:190) | <code>type="date"</code> | กำหนดชนิดช่องเป็นวันที่ |
| [191](D:/Pro/dorm-management-v2/app/pages/rentals.vue:191) | <code>required</code> | บังคับกรอกหรือเลือกค่าก่อนส่งฟอร์ม |
| [192](D:/Pro/dorm-management-v2/app/pages/rentals.vue:192) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [194](D:/Pro/dorm-management-v2/app/pages/rentals.vue:194) | <code>&lt;p v-if="errorMessage" role="alert"&gt;{{ errorMessage }}&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ errorMessage เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ / แสดงค่าจาก  errorMessage  |
| [195](D:/Pro/dorm-management-v2/app/pages/rentals.vue:195) | <code>&lt;button type="submit"&gt;เพิ่มสัญญา&lt;/button&gt;</code> | สร้างbutton / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [196](D:/Pro/dorm-management-v2/app/pages/rentals.vue:196) | <code>&lt;/form&gt;</code> | ปิดแท็ก form ที่เปิดไว้ก่อนหน้า |
| [198](D:/Pro/dorm-management-v2/app/pages/rentals.vue:198) | <code>&lt;h2&gt;สัญญาปัจจุบัน&lt;/h2&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [199](D:/Pro/dorm-management-v2/app/pages/rentals.vue:199) | <code>&lt;p v-if="!activeRentals.length"&gt;ยังไม่มีรายการสัญญาเช่า&lt;/p&gt;</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [202](D:/Pro/dorm-management-v2/app/pages/rentals.vue:202) | <code>&lt;table v-else&gt;</code> | เริ่มตารางรายการ |
| [203](D:/Pro/dorm-management-v2/app/pages/rentals.vue:203) | <code>&lt;thead&gt;</code> | เริ่มกลุ่มหัวคอลัมน์ |
| [204](D:/Pro/dorm-management-v2/app/pages/rentals.vue:204) | <code>&lt;tr&gt;</code> | สร้างแถวตาราง |
| [205](D:/Pro/dorm-management-v2/app/pages/rentals.vue:205) | <code>&lt;th scope="col"&gt;เลขห้อง&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [206](D:/Pro/dorm-management-v2/app/pages/rentals.vue:206) | <code>&lt;th scope="col"&gt;ผู้เช่า&lt;/th&gt;</code> | สร้างช่องหัวตาราง / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [207](D:/Pro/dorm-management-v2/app/pages/rentals.vue:207) | <code>&lt;th scope="col"&gt;วันเริ่มสัญญา&lt;/th&gt;</code> | สร้างช่องหัวตาราง / เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนคำที่แสดง |
| [208](D:/Pro/dorm-management-v2/app/pages/rentals.vue:208) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [209](D:/Pro/dorm-management-v2/app/pages/rentals.vue:209) | <code>&lt;/thead&gt;</code> | ปิดแท็ก thead ที่เปิดไว้ก่อนหน้า |
| [210](D:/Pro/dorm-management-v2/app/pages/rentals.vue:210) | <code>&lt;tbody&gt;</code> | เริ่มกลุ่มแถวข้อมูล |
| [211](D:/Pro/dorm-management-v2/app/pages/rentals.vue:211) | <code>&lt;tr v-for="rental in activeRentals" :key="rental.id"&gt;</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [212](D:/Pro/dorm-management-v2/app/pages/rentals.vue:212) | <code>&lt;td&gt;{{ rental.roomNumber }}&lt;/td&gt;</code> | สร้างช่องข้อมูล / แสดงค่าจาก  rental.roomNumber  |
| [213](D:/Pro/dorm-management-v2/app/pages/rentals.vue:213) | <code>&lt;td&gt;{{ rental.tenantName }}&lt;/td&gt;</code> | สร้างช่องข้อมูล / แสดงค่าจาก  rental.tenantName  |
| [214](D:/Pro/dorm-management-v2/app/pages/rentals.vue:214) | <code>&lt;td&gt;{{ rental.startDate }}&lt;/td&gt;</code> | สร้างช่องข้อมูล / แสดงค่าจาก  rental.startDate  |
| [215](D:/Pro/dorm-management-v2/app/pages/rentals.vue:215) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [216](D:/Pro/dorm-management-v2/app/pages/rentals.vue:216) | <code>&lt;/tbody&gt;</code> | ปิดแท็ก tbody ที่เปิดไว้ก่อนหน้า |
| [217](D:/Pro/dorm-management-v2/app/pages/rentals.vue:217) | <code>&lt;/table&gt;</code> | ปิดแท็ก table ที่เปิดไว้ก่อนหน้า |
| [218](D:/Pro/dorm-management-v2/app/pages/rentals.vue:218) | <code>&lt;h2&gt;ประวัติสัญญาที่คืนห้องแล้ว&lt;/h2&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [219](D:/Pro/dorm-management-v2/app/pages/rentals.vue:219) | <code>&lt;p v-if="!closedRentals.length"&gt;ยังไม่มีประวัติคืนห้อง&lt;/p&gt;</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [220](D:/Pro/dorm-management-v2/app/pages/rentals.vue:220) | <code>&lt;ul v-else&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [221](D:/Pro/dorm-management-v2/app/pages/rentals.vue:221) | <code>&lt;li v-for="rental in closedRentals" :key="rental.id"&gt;</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [222](D:/Pro/dorm-management-v2/app/pages/rentals.vue:222) | <code>สัญญา #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [223](D:/Pro/dorm-management-v2/app/pages/rentals.vue:223) | <code>· เริ่ม {{ rental.startDate }} · คืน {{ rental.returnDate }}</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [224](D:/Pro/dorm-management-v2/app/pages/rentals.vue:224) | <code>&lt;/li&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [225](D:/Pro/dorm-management-v2/app/pages/rentals.vue:225) | <code>&lt;/ul&gt;</code> | ส่วนแสดงผลหรือควบคุมฟอร์ม/ประวัติใน template; ใช้ชื่อข้อมูลจาก script setup |
| [226](D:/Pro/dorm-management-v2/app/pages/rentals.vue:226) | <code>&lt;/main&gt;</code> | ปิดแท็ก main ที่เปิดไว้ก่อนหน้า |
| [227](D:/Pro/dorm-management-v2/app/pages/rentals.vue:227) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [229](D:/Pro/dorm-management-v2/app/pages/rentals.vue:229) | <code>&lt;style scoped&gt;</code> | เริ่ม CSS ในไฟล์เดียวกัน scoped จำกัดรูปแบบกับ element ของคอมโพเนนต์นี้ |
| [230](D:/Pro/dorm-management-v2/app/pages/rentals.vue:230) | <code>.rental-page {</code> | เริ่มกฎ CSS สำหรับหน้าสัญญา |
| [232](D:/Pro/dorm-management-v2/app/pages/rentals.vue:232) | <code>max-width: 56rem;</code> | ความกว้างสูงสุด เปลี่ยนค่าถ้าต้องการให้หน้ากว้างขึ้น กำหนดเป็น 56rem |
| [233](D:/Pro/dorm-management-v2/app/pages/rentals.vue:233) | <code>margin-inline: auto;</code> | ระยะขอบซ้ายขวาตามทิศทางข้อความ auto ใช้จัดกึ่งกลาง กำหนดเป็น auto |
| [234](D:/Pro/dorm-management-v2/app/pages/rentals.vue:234) | <code>padding: 2rem 1rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 2rem 1rem |
| [235](D:/Pro/dorm-management-v2/app/pages/rentals.vue:235) | <code>font-family: system-ui, sans-serif;</code> | ชุดฟอนต์ ไล่ใช้ตามลำดับที่มีในเครื่อง กำหนดเป็น system-ui, sans-serif |
| [236](D:/Pro/dorm-management-v2/app/pages/rentals.vue:236) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [238](D:/Pro/dorm-management-v2/app/pages/rentals.vue:238) | <code>form {</code> | เริ่มกฎ CSS สำหรับฟอร์ม |
| [239](D:/Pro/dorm-management-v2/app/pages/rentals.vue:239) | <code>display: grid;</code> | รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น grid |
| [240](D:/Pro/dorm-management-v2/app/pages/rentals.vue:240) | <code>gap: 0.5rem;</code> | กำหนดระยะห่างระหว่างสมาชิก เป็น 0.5rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [241](D:/Pro/dorm-management-v2/app/pages/rentals.vue:241) | <code>max-width: 24rem;</code> | กำหนดความกว้างสูงสุด เป็น 24rem เปลี่ยนค่าที่นี่เพื่อปรับหน้าตา |
| [242](D:/Pro/dorm-management-v2/app/pages/rentals.vue:242) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [244](D:/Pro/dorm-management-v2/app/pages/rentals.vue:244) | <code>input,</code> | เลือกช่องกรอก ใช้ CSS ร่วมกับ selector ถัดไป |
| [245](D:/Pro/dorm-management-v2/app/pages/rentals.vue:245) | <code>select,</code> | เลือกช่องเลือก ใช้ CSS ร่วมกับ selector ถัดไป |
| [246](D:/Pro/dorm-management-v2/app/pages/rentals.vue:246) | <code>button {</code> | เริ่มกฎ CSS สำหรับปุ่ม |
| [248](D:/Pro/dorm-management-v2/app/pages/rentals.vue:248) | <code>padding: 0.5rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem |
| [249](D:/Pro/dorm-management-v2/app/pages/rentals.vue:249) | <code>font: inherit;</code> | รูปแบบตัวอักษร inherit รับจาก element แม่ กำหนดเป็น inherit |
| [250](D:/Pro/dorm-management-v2/app/pages/rentals.vue:250) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [252](D:/Pro/dorm-management-v2/app/pages/rentals.vue:252) | <code>table {</code> | เริ่มกฎ CSS สำหรับตาราง |
| [253](D:/Pro/dorm-management-v2/app/pages/rentals.vue:253) | <code>width: 100%;</code> | ความกว้าง 100% เท่าพื้นที่ของ element แม่ กำหนดเป็น 100% |
| [254](D:/Pro/dorm-management-v2/app/pages/rentals.vue:254) | <code>border-collapse: collapse;</code> | การรวมเส้นขอบเซลล์ตาราง collapse รวมให้เป็นเส้นเดียว กำหนดเป็น collapse |
| [255](D:/Pro/dorm-management-v2/app/pages/rentals.vue:255) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [257](D:/Pro/dorm-management-v2/app/pages/rentals.vue:257) | <code>th,</code> | เลือกช่องหัวตาราง ใช้ CSS ร่วมกับ selector ถัดไป |
| [258](D:/Pro/dorm-management-v2/app/pages/rentals.vue:258) | <code>td {</code> | เริ่มกฎ CSS สำหรับช่องข้อมูลตาราง |
| [259](D:/Pro/dorm-management-v2/app/pages/rentals.vue:259) | <code>padding: 0.5rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem |
| [260](D:/Pro/dorm-management-v2/app/pages/rentals.vue:260) | <code>border-bottom: 1px solid #cbd5e1;</code> | เส้นขอบเฉพาะด้านล่าง กำหนดเป็น 1px solid #cbd5e1 |
| [261](D:/Pro/dorm-management-v2/app/pages/rentals.vue:261) | <code>text-align: left;</code> | จัดข้อความ left ชิดซ้าย right ชิดขวา กำหนดเป็น left |
| [262](D:/Pro/dorm-management-v2/app/pages/rentals.vue:262) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [263](D:/Pro/dorm-management-v2/app/pages/rentals.vue:263) | <code>&lt;/style&gt;</code> | จบ CSS ของหน้า |

## app/pages/room.vue

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [2](D:/Pro/dorm-management-v2/app/pages/room.vue:2) | <code>&lt;script setup lang="ts"&gt;</code> | เริ่ม TypeScript แบบ script setup ตัวแปรและฟังก์ชันด้านในใช้กับ template ได้โดยตรง |
| [3](D:/Pro/dorm-management-v2/app/pages/room.vue:3) | <code>import { ref } from 'vue'</code> | นำเข้า ref เพื่อสร้างค่าที่ Vue ติดตามและอัปเดตหน้าจอ |
| [4](D:/Pro/dorm-management-v2/app/pages/room.vue:4) | <code>import { useRoomList } from '~/composables/useRoomList'</code> | รับฟังก์ชันจัดการห้องจาก app/composables/useRoomList.ts |
| [8](D:/Pro/dorm-management-v2/app/pages/room.vue:8) | <code>const {</code> | เริ่มแยกชื่อหลาย field ออกจาก object ผลลัพธ์ที่เรียกในบรรทัดปิดกลุ่ม |
| [9](D:/Pro/dorm-management-v2/app/pages/room.vue:9) | <code>rooms, roomTypes, roomStatuses, search, statusFilter, visibleRooms,</code> | รับรายการ ตัวเลือก คำค้น ตัวกรอง และค่าคำนวณจาก useRoomList หรือคืนค่าให้ผู้เรียกตามตำแหน่ง |
| [10](D:/Pro/dorm-management-v2/app/pages/room.vue:10) | <code>form, editingId, errorMessage, successMessage, resetForm, editRoom, saveRoom,</code> | รับหรือส่งข้อมูลฟอร์ม ข้อความ และฟังก์ชันของหน้าห้องพักตามบล็อกที่อยู่ |
| [11](D:/Pro/dorm-management-v2/app/pages/room.vue:11) | <code>} = useRoomList()</code> | เรียก useRoomList แล้วรับ state/ฟังก์ชันที่ระบุด้านบนให้ template ใช้ |
| [14](D:/Pro/dorm-management-v2/app/pages/room.vue:14) | <code>const roomNumberInput = ref&lt;HTMLInputElement &#124; null&gt;(null)</code> | เก็บการอ้างถึง input จริงใน DOM เริ่ม null ก่อน mount และเชื่อมกับ ref ใน template |
| [15](D:/Pro/dorm-management-v2/app/pages/room.vue:15) | <code>&lt;/script&gt;</code> | จบส่วน TypeScript ของหน้า |
| [17](D:/Pro/dorm-management-v2/app/pages/room.vue:17) | <code>&lt;template&gt;</code> | เริ่มโครง HTML ที่ Vue จะนำไปแสดง ถ้าอยู่ภายในฟอร์ม template ใช้รวมหลาย element โดยไม่สร้างกล่อง DOM เพิ่ม |
| [18](D:/Pro/dorm-management-v2/app/pages/room.vue:18) | <code>&lt;main class="room-page"&gt;</code> | เริ่มเนื้อหาหลักของหน้า / ใช้คลาส room-page เชื่อมกับ selector ใน CSS |
| [19](D:/Pro/dorm-management-v2/app/pages/room.vue:19) | <code>&lt;NuxtLink to="/"&gt;กลับหน้าแรก&lt;/NuxtLink&gt;</code> | สร้างลิงก์ภายในแอปไป / เปลี่ยน to ถ้าต้องการปลายทางอื่น และเปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อเมนู |
| [20](D:/Pro/dorm-management-v2/app/pages/room.vue:20) | <code>&lt;h1&gt;ห้องพัก&lt;/h1&gt;</code> | แสดงหัวข้อหลัก เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ |
| [22](D:/Pro/dorm-management-v2/app/pages/room.vue:22) | <code>&lt;section class="panel" aria-labelledby="room-form-title"&gt;</code> | เริ่มส่วนเนื้อหาที่มีหัวข้อ / ใช้คลาส panel เชื่อมกับ selector ใน CSS |
| [23](D:/Pro/dorm-management-v2/app/pages/room.vue:23) | <code>&lt;h2 id="room-form-title"&gt;{{ editingId === null ? 'เพิ่มห้องพัก' : 'แก้ไขห้องพัก' }}&lt;/h2&gt;</code> | แสดงหัวข้อรอง เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ / แสดงค่าจาก  editingId === null ? 'เพิ่มห้องพัก' : 'แก้ไขห้องพัก'  / ? : เลือกข้อความตามโหมดเพิ่มหรือแก้ไขห้อง |
| [25](D:/Pro/dorm-management-v2/app/pages/room.vue:25) | <code>&lt;form @submit.prevent="saveRoom"&gt;</code> | สร้างฟอร์ม .prevent กันการส่งฟอร์มแบบโหลดหน้าใหม่ แล้วเรียก saveRoom เมื่อ submit ผ่านการตรวจของเบราว์เซอร์ |
| [26](D:/Pro/dorm-management-v2/app/pages/room.vue:26) | <code>&lt;div class="fields"&gt;</code> | เริ่มกล่องจัดกลุ่ม element / ใช้คลาส fields เชื่อมกับ selector ใน CSS |
| [27](D:/Pro/dorm-management-v2/app/pages/room.vue:27) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [28](D:/Pro/dorm-management-v2/app/pages/room.vue:28) | <code>เลขห้อง</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [30](D:/Pro/dorm-management-v2/app/pages/room.vue:30) | <code>&lt;input ref="roomNumberInput" v-model="form.number" required&gt;</code> | สร้างช่องกรอก ข้อความ / เชื่อมสองทางกับ form.number / required บังคับกรอกก่อน submit |
| [31](D:/Pro/dorm-management-v2/app/pages/room.vue:31) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [32](D:/Pro/dorm-management-v2/app/pages/room.vue:32) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [33](D:/Pro/dorm-management-v2/app/pages/room.vue:33) | <code>ประเภทห้อง</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [34](D:/Pro/dorm-management-v2/app/pages/room.vue:34) | <code>&lt;select v-model="form.type"&gt;</code> | สร้างช่องเลือกจาก option ที่อยู่ภายใน / เชื่อมสองทางกับ form.type |
| [35](D:/Pro/dorm-management-v2/app/pages/room.vue:35) | <code>&lt;option v-for="type in roomTypes" :key="type" :value="type"&gt;{{ type }}&lt;/option&gt;</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select / วน type in roomTypes เพื่อสร้างรายการซ้ำตามข้อมูล / กำหนดค่าตัวเลือกจากตัวแปร type / แสดงค่าจาก  type  |
| [36](D:/Pro/dorm-management-v2/app/pages/room.vue:36) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [37](D:/Pro/dorm-management-v2/app/pages/room.vue:37) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [38](D:/Pro/dorm-management-v2/app/pages/room.vue:38) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [39](D:/Pro/dorm-management-v2/app/pages/room.vue:39) | <code>ค่าเช่าต่อเดือน (บาท)</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [40](D:/Pro/dorm-management-v2/app/pages/room.vue:40) | <code>&lt;input v-model.number="form.rent" type="number" min="0.01" step="0.01" required&gt;</code> | สร้างช่องกรอก ตัวเลข / เชื่อมสองทางกับ form.rent และ .number ช่วยแปลงค่าที่พิมพ์เป็นตัวเลข / required บังคับกรอกก่อน submit / min=0.01 กำหนดค่าต่ำสุดและ step=0.01 กำหนดช่วงทศนิยม ควรแก้พร้อมเงื่อนไขใน saveRoom |
| [41](D:/Pro/dorm-management-v2/app/pages/room.vue:41) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [42](D:/Pro/dorm-management-v2/app/pages/room.vue:42) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [43](D:/Pro/dorm-management-v2/app/pages/room.vue:43) | <code>สถานะ</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [44](D:/Pro/dorm-management-v2/app/pages/room.vue:44) | <code>&lt;select v-model="form.status"&gt;</code> | สร้างช่องเลือกจาก option ที่อยู่ภายใน / เชื่อมสองทางกับ form.status |
| [45](D:/Pro/dorm-management-v2/app/pages/room.vue:45) | <code>&lt;option v-for="(label, status) in roomStatuses" :key="status" :value="status"&gt;{{ label }}&lt;/option&gt;</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select / วน (label, status) in roomStatuses เพื่อสร้างรายการซ้ำตามข้อมูล / กำหนดค่าตัวเลือกจากตัวแปร status / แสดงค่าจาก  label  |
| [46](D:/Pro/dorm-management-v2/app/pages/room.vue:46) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [47](D:/Pro/dorm-management-v2/app/pages/room.vue:47) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [48](D:/Pro/dorm-management-v2/app/pages/room.vue:48) | <code>&lt;/div&gt;</code> | ปิดแท็ก div ที่เปิดไว้ก่อนหน้า |
| [49](D:/Pro/dorm-management-v2/app/pages/room.vue:49) | <code>&lt;p v-if="errorMessage" role="alert" class="error"&gt;{{ errorMessage }}&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ errorMessage เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ / ใช้คลาส error เชื่อมกับ selector ใน CSS / แสดงค่าจาก  errorMessage  |
| [50](D:/Pro/dorm-management-v2/app/pages/room.vue:50) | <code>&lt;p v-if="successMessage" role="status"&gt;{{ successMessage }}&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ successMessage เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ / แสดงค่าจาก  successMessage  |
| [51](D:/Pro/dorm-management-v2/app/pages/room.vue:51) | <code>&lt;div class="actions"&gt;</code> | เริ่มกล่องจัดกลุ่ม element / ใช้คลาส actions เชื่อมกับ selector ใน CSS |
| [52](D:/Pro/dorm-management-v2/app/pages/room.vue:52) | <code>&lt;button type="submit" class="primary"&gt;{{ editingId === null ? 'เพิ่มห้อง' : 'บันทึกการแก้ไข' }}&lt;/button&gt;</code> | สร้างปุ่ม ส่งฟอร์ม / ใช้คลาส primary เชื่อมกับ selector ใน CSS / แสดงค่าจาก  editingId === null ? 'เพิ่มห้อง' : 'บันทึกการแก้ไข'  / ? : เลือกข้อความตามโหมดเพิ่มหรือแก้ไขห้อง |
| [53](D:/Pro/dorm-management-v2/app/pages/room.vue:53) | <code>&lt;button v-if="editingId !== null" type="button" @click="resetForm"&gt;ยกเลิก&lt;/button&gt;</code> | สร้างปุ่ม ยกเลิกและเรียก resetForm / แสดงเฉพาะเมื่อ editingId !== null เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ |
| [54](D:/Pro/dorm-management-v2/app/pages/room.vue:54) | <code>&lt;/div&gt;</code> | ปิดแท็ก div ที่เปิดไว้ก่อนหน้า |
| [55](D:/Pro/dorm-management-v2/app/pages/room.vue:55) | <code>&lt;/form&gt;</code> | ปิดแท็ก form ที่เปิดไว้ก่อนหน้า |
| [56](D:/Pro/dorm-management-v2/app/pages/room.vue:56) | <code>&lt;/section&gt;</code> | ปิดแท็ก section ที่เปิดไว้ก่อนหน้า |
| [58](D:/Pro/dorm-management-v2/app/pages/room.vue:58) | <code>&lt;section class="panel" aria-labelledby="room-list-title"&gt;</code> | เริ่มส่วนเนื้อหาที่มีหัวข้อ / ใช้คลาส panel เชื่อมกับ selector ใน CSS |
| [59](D:/Pro/dorm-management-v2/app/pages/room.vue:59) | <code>&lt;h2 id="room-list-title"&gt;รายการห้องพัก&lt;/h2&gt;</code> | แสดงหัวข้อรอง เปลี่ยนข้อความในแท็กเพื่อเปลี่ยนชื่อหัวข้อ |
| [61](D:/Pro/dorm-management-v2/app/pages/room.vue:61) | <code>&lt;div class="fields"&gt;</code> | เริ่มกล่องจัดกลุ่ม element / ใช้คลาส fields เชื่อมกับ selector ใน CSS |
| [62](D:/Pro/dorm-management-v2/app/pages/room.vue:62) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [63](D:/Pro/dorm-management-v2/app/pages/room.vue:63) | <code>ค้นหาตามเลขห้อง</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [64](D:/Pro/dorm-management-v2/app/pages/room.vue:64) | <code>&lt;input v-model="search" type="search" placeholder="เช่น 101"&gt;</code> | สร้างช่องกรอก ค้นหา / เชื่อมสองทางกับ search / แสดงคำใบ้ เช่น 101 เมื่อช่องว่าง เปลี่ยนคำใบ้ตรงนี้ |
| [65](D:/Pro/dorm-management-v2/app/pages/room.vue:65) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [66](D:/Pro/dorm-management-v2/app/pages/room.vue:66) | <code>&lt;label&gt;</code> | ป้ายชื่อช่องกรอก for ต้องตรงกับ id ของช่อง ถ้า label ครอบ input โดยตรงก็เชื่อมกันได้ |
| [67](D:/Pro/dorm-management-v2/app/pages/room.vue:67) | <code>กรองตามสถานะ</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [68](D:/Pro/dorm-management-v2/app/pages/room.vue:68) | <code>&lt;select v-model="statusFilter"&gt;</code> | สร้างช่องเลือกจาก option ที่อยู่ภายใน / เชื่อมสองทางกับ statusFilter |
| [69](D:/Pro/dorm-management-v2/app/pages/room.vue:69) | <code>&lt;option value=""&gt;ทุกสถานะ&lt;/option&gt;</code> | สร้างตัวเลือก ค่าว่างหมายถึงทุกสถานะ |
| [70](D:/Pro/dorm-management-v2/app/pages/room.vue:70) | <code>&lt;option v-for="(label, status) in roomStatuses" :key="status" :value="status"&gt;{{ label }}&lt;/option&gt;</code> | สร้างตัวเลือก เมื่อเลือกจะส่งค่า value เข้า select / วน (label, status) in roomStatuses เพื่อสร้างรายการซ้ำตามข้อมูล / กำหนดค่าตัวเลือกจากตัวแปร status / แสดงค่าจาก  label  |
| [71](D:/Pro/dorm-management-v2/app/pages/room.vue:71) | <code>&lt;/select&gt;</code> | ปิดแท็ก select ที่เปิดไว้ก่อนหน้า |
| [72](D:/Pro/dorm-management-v2/app/pages/room.vue:72) | <code>&lt;/label&gt;</code> | ปิดแท็ก label ที่เปิดไว้ก่อนหน้า |
| [73](D:/Pro/dorm-management-v2/app/pages/room.vue:73) | <code>&lt;/div&gt;</code> | ปิดแท็ก div ที่เปิดไว้ก่อนหน้า |
| [74](D:/Pro/dorm-management-v2/app/pages/room.vue:74) | <code>&lt;p class="hint"&gt;แสดง {{ visibleRooms.length }} จาก {{ rooms.length }} ห้อง&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / ใช้คลาส hint เชื่อมกับ selector ใน CSS / แสดงค่าจาก  visibleRooms.length ,  rooms.length  |
| [75](D:/Pro/dorm-management-v2/app/pages/room.vue:75) | <code>&lt;p v-if="!visibleRooms.length"&gt;ไม่พบห้องที่ตรงกับตัวกรอง&lt;/p&gt;</code> | แสดงข้อความหรือข้อมูลสรุปในย่อหน้า / แสดงเฉพาะเมื่อ !visibleRooms.length เป็นจริง ! แปลว่าปฏิเสธ .length คือจำนวนรายการ |
| [76](D:/Pro/dorm-management-v2/app/pages/room.vue:76) | <code>&lt;div v-else class="table-wrap"&gt;</code> | เริ่มกล่องจัดกลุ่ม element / ใช้คลาส table-wrap เชื่อมกับ selector ใน CSS |
| [77](D:/Pro/dorm-management-v2/app/pages/room.vue:77) | <code>&lt;table aria-labelledby="room-list-title"&gt;</code> | เริ่มตารางรายการ |
| [78](D:/Pro/dorm-management-v2/app/pages/room.vue:78) | <code>&lt;thead&gt;</code> | เริ่มกลุ่มหัวคอลัมน์ |
| [79](D:/Pro/dorm-management-v2/app/pages/room.vue:79) | <code>&lt;tr&gt;</code> | สร้างแถวตาราง |
| [80](D:/Pro/dorm-management-v2/app/pages/room.vue:80) | <code>&lt;th scope="col"&gt;เลขห้อง&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [81](D:/Pro/dorm-management-v2/app/pages/room.vue:81) | <code>&lt;th scope="col"&gt;ประเภทห้อง&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [82](D:/Pro/dorm-management-v2/app/pages/room.vue:82) | <code>&lt;th scope="col" class="rent"&gt;ค่าเช่า (บาท/เดือน)&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope / ใช้คลาส rent เชื่อมกับ selector ใน CSS |
| [83](D:/Pro/dorm-management-v2/app/pages/room.vue:83) | <code>&lt;th scope="col"&gt;สถานะ&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [84](D:/Pro/dorm-management-v2/app/pages/room.vue:84) | <code>&lt;th scope="col"&gt;จัดการ&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope |
| [85](D:/Pro/dorm-management-v2/app/pages/room.vue:85) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [86](D:/Pro/dorm-management-v2/app/pages/room.vue:86) | <code>&lt;/thead&gt;</code> | ปิดแท็ก thead ที่เปิดไว้ก่อนหน้า |
| [87](D:/Pro/dorm-management-v2/app/pages/room.vue:87) | <code>&lt;tbody&gt;</code> | เริ่มกลุ่มแถวข้อมูล |
| [89](D:/Pro/dorm-management-v2/app/pages/room.vue:89) | <code>&lt;tr v-for="room in visibleRooms" :key="room.id"&gt;</code> | สร้างแถวตาราง / วน room in visibleRooms เพื่อสร้างรายการซ้ำตามข้อมูล |
| [90](D:/Pro/dorm-management-v2/app/pages/room.vue:90) | <code>&lt;th scope="row"&gt;{{ room.number }}&lt;/th&gt;</code> | สร้างช่องหัวคอลัมน์หรือหัวแถวตามค่า scope / แสดงค่าจาก  room.number  |
| [91](D:/Pro/dorm-management-v2/app/pages/room.vue:91) | <code>&lt;td&gt;{{ room.type }}&lt;/td&gt;</code> | สร้างช่องข้อมูลในแถว / แสดงค่าจาก  room.type  |
| [92](D:/Pro/dorm-management-v2/app/pages/room.vue:92) | <code>&lt;td class="rent"&gt;{{ room.rent.toLocaleString('th-TH') }}&lt;/td&gt;</code> | สร้างช่องข้อมูลในแถว / ใช้คลาส rent เชื่อมกับ selector ใน CSS / แสดงค่าจาก  room.rent.toLocaleString('th-TH')  / toLocaleString จัดรูปแบบตัวเลขตามภาษาไทย |
| [93](D:/Pro/dorm-management-v2/app/pages/room.vue:93) | <code>&lt;td&gt;{{ roomStatuses[room.status] }}&lt;/td&gt;</code> | สร้างช่องข้อมูลในแถว / แสดงค่าจาก  roomStatuses[room.status]  / ใช้รหัสสถานะค้นหาข้อความแสดงจาก roomStatuses |
| [94](D:/Pro/dorm-management-v2/app/pages/room.vue:94) | <code>&lt;td&gt;</code> | สร้างช่องข้อมูลในแถว |
| [95](D:/Pro/dorm-management-v2/app/pages/room.vue:95) | <code>&lt;button</code> | สร้างปุ่ม แก้ไขห้อง โดยมี attribute ต่อในบรรทัดด้านล่าง |
| [96](D:/Pro/dorm-management-v2/app/pages/room.vue:96) | <code>type="button"</code> | กำหนดปุ่มชนิด button เพื่อให้กดแก้ไขแล้วไม่ส่งฟอร์ม |
| [97](D:/Pro/dorm-management-v2/app/pages/room.vue:97) | <code>:aria-label="'แก้ไขห้อง ' + room.number"</code> | สร้างชื่อปุ่มสำหรับเทคโนโลยีช่วยอ่าน โดยต่อข้อความกับเลขห้อง |
| [98](D:/Pro/dorm-management-v2/app/pages/room.vue:98) | <code>@click="editRoom(room); roomNumberInput?.focus()"</code> | กดแล้วเรียก editRoom(room) จากนั้นโฟกัสช่องเลขห้องด้วย focus; ?. เรียกเมื่อ input ref มีค่าแล้ว |
| [99](D:/Pro/dorm-management-v2/app/pages/room.vue:99) | <code>&gt;</code> | จบรายการ attribute ของแท็กเปิดที่เขียนแยกหลายบรรทัด เนื้อหา element จะเริ่มหลังจากนี้ |
| [100](D:/Pro/dorm-management-v2/app/pages/room.vue:100) | <code>แก้ไข</code> | ข้อความที่แสดงบนหน้าเว็บ เปลี่ยนคำในบรรทัดนี้เพื่อเปลี่ยนป้ายหรือคำอธิบาย |
| [101](D:/Pro/dorm-management-v2/app/pages/room.vue:101) | <code>&lt;/button&gt;</code> | ปิดแท็ก button ที่เปิดไว้ก่อนหน้า |
| [102](D:/Pro/dorm-management-v2/app/pages/room.vue:102) | <code>&lt;/td&gt;</code> | ปิดแท็ก td ที่เปิดไว้ก่อนหน้า |
| [103](D:/Pro/dorm-management-v2/app/pages/room.vue:103) | <code>&lt;/tr&gt;</code> | ปิดแท็ก tr ที่เปิดไว้ก่อนหน้า |
| [104](D:/Pro/dorm-management-v2/app/pages/room.vue:104) | <code>&lt;/tbody&gt;</code> | ปิดแท็ก tbody ที่เปิดไว้ก่อนหน้า |
| [105](D:/Pro/dorm-management-v2/app/pages/room.vue:105) | <code>&lt;/table&gt;</code> | ปิดแท็ก table ที่เปิดไว้ก่อนหน้า |
| [106](D:/Pro/dorm-management-v2/app/pages/room.vue:106) | <code>&lt;/div&gt;</code> | ปิดแท็ก div ที่เปิดไว้ก่อนหน้า |
| [107](D:/Pro/dorm-management-v2/app/pages/room.vue:107) | <code>&lt;/section&gt;</code> | ปิดแท็ก section ที่เปิดไว้ก่อนหน้า |
| [108](D:/Pro/dorm-management-v2/app/pages/room.vue:108) | <code>&lt;/main&gt;</code> | ปิดแท็ก main ที่เปิดไว้ก่อนหน้า |
| [109](D:/Pro/dorm-management-v2/app/pages/room.vue:109) | <code>&lt;/template&gt;</code> | จบกลุ่ม template |
| [111](D:/Pro/dorm-management-v2/app/pages/room.vue:111) | <code>&lt;style scoped&gt;</code> | เริ่ม CSS ในไฟล์เดียวกัน scoped จำกัดรูปแบบกับ element ของคอมโพเนนต์นี้ |
| [114](D:/Pro/dorm-management-v2/app/pages/room.vue:114) | <code>.room-page {</code> | เริ่มกฎสำหรับ หน้าห้องพัก |
| [116](D:/Pro/dorm-management-v2/app/pages/room.vue:116) | <code>max-width: 56rem;</code> | ความกว้างสูงสุด เปลี่ยนค่าถ้าต้องการให้หน้ากว้างขึ้น กำหนดเป็น 56rem |
| [117](D:/Pro/dorm-management-v2/app/pages/room.vue:117) | <code>margin-inline: auto;</code> | ระยะขอบซ้ายขวาตามทิศทางข้อความ auto ใช้จัดกึ่งกลาง กำหนดเป็น auto |
| [118](D:/Pro/dorm-management-v2/app/pages/room.vue:118) | <code>padding: 2rem 1rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 2rem 1rem |
| [119](D:/Pro/dorm-management-v2/app/pages/room.vue:119) | <code>color: #0f172a;</code> | สีตัวอักษร กำหนดเป็น #0f172a |
| [120](D:/Pro/dorm-management-v2/app/pages/room.vue:120) | <code>font-family: system-ui, sans-serif;</code> | ชุดฟอนต์ ไล่ใช้ตามลำดับที่มีในเครื่อง กำหนดเป็น system-ui, sans-serif |
| [121](D:/Pro/dorm-management-v2/app/pages/room.vue:121) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [123](D:/Pro/dorm-management-v2/app/pages/room.vue:123) | <code>h1 { margin-bottom: 0.25rem; }</code> | เริ่มกฎสำหรับ หัวข้อหลัก / ระยะห่างด้านล่าง กำหนดเป็น 0.25rem |
| [124](D:/Pro/dorm-management-v2/app/pages/room.vue:124) | <code>h2 { margin-top: 0; font-size: 1.25rem; }</code> | เริ่มกฎสำหรับ หัวข้อรอง / ระยะห่างด้านบน กำหนดเป็น 0 / ขนาดตัวอักษร กำหนดเป็น 1.25rem |
| [125](D:/Pro/dorm-management-v2/app/pages/room.vue:125) | <code>.hint { color: #475569; }</code> | เริ่มกฎสำหรับ ข้อความคำใบ้ / สีตัวอักษร กำหนดเป็น #475569 |
| [127](D:/Pro/dorm-management-v2/app/pages/room.vue:127) | <code>.panel {</code> | เริ่มกฎสำหรับ กรอบเนื้อหา |
| [128](D:/Pro/dorm-management-v2/app/pages/room.vue:128) | <code>margin-block: 1.25rem;</code> | ระยะขอบแนวตั้งด้านนอก กำหนดเป็น 1.25rem |
| [129](D:/Pro/dorm-management-v2/app/pages/room.vue:129) | <code>padding: 1rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 1rem |
| [130](D:/Pro/dorm-management-v2/app/pages/room.vue:130) | <code>border: 1px solid #cbd5e1;</code> | ความหนา รูปแบบ และสีของเส้นขอบ กำหนดเป็น 1px solid #cbd5e1 |
| [131](D:/Pro/dorm-management-v2/app/pages/room.vue:131) | <code>border-radius: 0.75rem;</code> | ความมนของมุม กำหนดเป็น 0.75rem |
| [132](D:/Pro/dorm-management-v2/app/pages/room.vue:132) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [135](D:/Pro/dorm-management-v2/app/pages/room.vue:135) | <code>.fields {</code> | เริ่มกฎสำหรับ กลุ่มช่องกรอก |
| [136](D:/Pro/dorm-management-v2/app/pages/room.vue:136) | <code>display: grid;</code> | รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น grid |
| [137](D:/Pro/dorm-management-v2/app/pages/room.vue:137) | <code>grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));</code> | แบ่งคอลัมน์ให้พอดีพื้นที่และให้แต่ละช่องกว้างใกล้เคียงกัน ขั้นต่ำพยายามได้ 10rem แต่ไม่เกินพื้นที่จริง กำหนดเป็น repeat(auto-fit, minmax(min(100%, 10rem), 1fr)) |
| [138](D:/Pro/dorm-management-v2/app/pages/room.vue:138) | <code>gap: 0.75rem;</code> | ระยะห่างระหว่างสมาชิกใน grid/flex กำหนดเป็น 0.75rem |
| [139](D:/Pro/dorm-management-v2/app/pages/room.vue:139) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [141](D:/Pro/dorm-management-v2/app/pages/room.vue:141) | <code>label { display: grid; gap: 0.35rem; }</code> | เริ่มกฎสำหรับ ป้ายชื่อช่องกรอก / รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น grid / ระยะห่างระหว่างสมาชิกใน grid/flex กำหนดเป็น 0.35rem |
| [143](D:/Pro/dorm-management-v2/app/pages/room.vue:143) | <code>input, select, button {</code> | เริ่มกฎสำหรับ ช่องกรอก, ช่องเลือก, ปุ่ม |
| [144](D:/Pro/dorm-management-v2/app/pages/room.vue:144) | <code>min-width: 0;</code> | ความกว้างขั้นต่ำ ค่า 0 ช่วยให้ช่องย่อตามพื้นที่ได้ กำหนดเป็น 0 |
| [145](D:/Pro/dorm-management-v2/app/pages/room.vue:145) | <code>padding: 0.5rem 0.65rem;</code> | ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.5rem 0.65rem |
| [146](D:/Pro/dorm-management-v2/app/pages/room.vue:146) | <code>border: 1px solid #64748b;</code> | ความหนา รูปแบบ และสีของเส้นขอบ กำหนดเป็น 1px solid #64748b |
| [147](D:/Pro/dorm-management-v2/app/pages/room.vue:147) | <code>border-radius: 0.375rem;</code> | ความมนของมุม กำหนดเป็น 0.375rem |
| [148](D:/Pro/dorm-management-v2/app/pages/room.vue:148) | <code>background: white;</code> | พื้นหลังของ element กำหนดเป็น white |
| [149](D:/Pro/dorm-management-v2/app/pages/room.vue:149) | <code>color: inherit;</code> | สีตัวอักษร กำหนดเป็น inherit |
| [150](D:/Pro/dorm-management-v2/app/pages/room.vue:150) | <code>font: inherit;</code> | รูปแบบตัวอักษร inherit รับจาก element แม่ กำหนดเป็น inherit |
| [151](D:/Pro/dorm-management-v2/app/pages/room.vue:151) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [153](D:/Pro/dorm-management-v2/app/pages/room.vue:153) | <code>button { cursor: pointer; }</code> | เริ่มกฎสำหรับ ปุ่ม / รูปตัวชี้เมาส์ pointer ใช้กับสิ่งที่คลิกได้ กำหนดเป็น pointer |
| [154](D:/Pro/dorm-management-v2/app/pages/room.vue:154) | <code>.primary { background: #1e40af; color: white; border-color: #1e40af; }</code> | เริ่มกฎสำหรับ ปุ่มหลัก / พื้นหลังของ element กำหนดเป็น #1e40af / สีตัวอักษร กำหนดเป็น white / สีเส้นขอบ กำหนดเป็น #1e40af |
| [155](D:/Pro/dorm-management-v2/app/pages/room.vue:155) | <code>.actions { display: flex; gap: 0.5rem; margin-top: 1rem; }</code> | เริ่มกฎสำหรับ กลุ่มปุ่ม / รูปแบบจัดวาง เช่น grid เป็นตาราง flex เรียงแบบยืดหยุ่น block เริ่มบล็อกใหม่ กำหนดเป็น flex / ระยะห่างระหว่างสมาชิกใน grid/flex กำหนดเป็น 0.5rem / ระยะห่างด้านบน กำหนดเป็น 1rem |
| [156](D:/Pro/dorm-management-v2/app/pages/room.vue:156) | <code>.error { color: #b91c1c; }</code> | เริ่มกฎสำหรับ ข้อความผิดพลาด / สีตัวอักษร กำหนดเป็น #b91c1c |
| [158](D:/Pro/dorm-management-v2/app/pages/room.vue:158) | <code>.table-wrap { overflow-x: auto; }</code> | เริ่มกฎสำหรับ กล่องครอบตาราง / วิธีแสดงเมื่อเนื้อหาล้นแนวนอน auto ให้เลื่อนได้เมื่อต้องใช้ กำหนดเป็น auto |
| [160](D:/Pro/dorm-management-v2/app/pages/room.vue:160) | <code>table { width: 100%; border-collapse: collapse; }</code> | เริ่มกฎสำหรับ ตาราง / ความกว้าง 100% เท่าพื้นที่ของ element แม่ กำหนดเป็น 100% / การรวมเส้นขอบเซลล์ตาราง collapse รวมให้เป็นเส้นเดียว กำหนดเป็น collapse |
| [161](D:/Pro/dorm-management-v2/app/pages/room.vue:161) | <code>th, td { padding: 0.65rem; border-bottom: 1px solid #cbd5e1; text-align: left; }</code> | เริ่มกฎสำหรับ ช่องหัวตาราง, ช่องข้อมูล / ระยะด้านใน ค่าแรกแนวตั้ง ค่าที่สองแนวนอน ถ้ามีค่าเดียวใช้ทุกด้าน กำหนดเป็น 0.65rem / เส้นขอบเฉพาะด้านล่าง กำหนดเป็น 1px solid #cbd5e1 / จัดข้อความ left ชิดซ้าย right ชิดขวา กำหนดเป็น left |
| [162](D:/Pro/dorm-management-v2/app/pages/room.vue:162) | <code>thead { background: #f1f5f9; }</code> | เริ่มกฎสำหรับ ส่วนหัวตาราง / พื้นหลังของ element กำหนดเป็น #f1f5f9 |
| [163](D:/Pro/dorm-management-v2/app/pages/room.vue:163) | <code>.rent { text-align: right; font-variant-numeric: tabular-nums; }</code> | เริ่มกฎสำหรับ ช่องค่าเช่า / จัดข้อความ left ชิดซ้าย right ชิดขวา กำหนดเป็น right / รูปแบบเลข tabular-nums ทำให้ตัวเลขแต่ละหลักกว้างเท่ากันเมื่อฟอนต์รองรับ กำหนดเป็น tabular-nums |
| [164](D:/Pro/dorm-management-v2/app/pages/room.vue:164) | <code>&lt;/style&gt;</code> | จบ CSS ของหน้า |

## app/composables/useDormDemo.ts

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [1](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:1) | <code>import { computed } from 'vue'</code> | นำเข้า computed เพื่อคำนวณตัวเลือกห้องใหม่ตาม state ที่เปลี่ยน |
| [2](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:2) | <code>import { useState } from '#app'</code> | นำเข้า useState จาก Nuxt เพื่อเก็บข้อมูลร่วมตามชื่อ key ภายในแอป |
| [3](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:3) | <code>import { useSharedRooms } from '~/composables/useRoomList'</code> | รับฟังก์ชันต้นทางห้องจาก useRoomList.ts ให้ทุกหน้าอ่าน state ชุดเดียว |
| [6](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:6) | <code>export interface Booking {</code> | ประกาศรูปแบบข้อมูลการจองและให้ไฟล์อื่น import type นี้ได้ |
| [7](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:7) | <code>id: number</code> | ID ไม่ซ้ำของรายการ เก็บประวัติเดิมไว้จึงไม่ใช้ ID สัญญาซ้ำ |
| [8](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:8) | <code>roomId: number</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [9](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:9) | <code>rentalId: number &#124; null</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [10](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:10) | <code>roomNumber: string</code> | roomNumber เก็บเลขห้องเป็นข้อความ เช่น 101 ต้องใช้ชื่อนี้ให้ตรงกับ form และ v-model |
| [11](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:11) | <code>guestName: string</code> | guestName เก็บชื่อผู้จองเป็นข้อความ |
| [12](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:12) | <code>moveInDate: string</code> | moveInDate เก็บวันที่เข้าพักเป็นข้อความรูปแบบ YYYY-MM-DD จาก input date |
| [13](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:13) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [16](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:16) | <code>export interface Rental {</code> | ประกาศรูปแบบข้อมูลสัญญาเช่าเพื่อให้ไฟล์อื่นใช้ตรวจชนิดข้อมูล |
| [17](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:17) | <code>monthlyRent: number</code> | ค่าเช่ารายเดือนที่คัดลอกตอนสร้างสัญญา ไม่เปลี่ยนตามราคาห้องในภายหลัง |
| [18](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:18) | <code>id: number</code> | ID ไม่ซ้ำของรายการ เก็บประวัติเดิมไว้จึงไม่ใช้ ID สัญญาซ้ำ |
| [19](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:19) | <code>roomId: number</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [20](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:20) | <code>status: 'ACTIVE' &#124; 'CLOSED'</code> | สถานะ ACTIVE คือสัญญาปัจจุบัน CLOSED คือคืนห้องแล้ว |
| [21](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:21) | <code>returnDate: string &#124; null</code> | วันคืนห้องที่เลือกหรือบันทึกในประวัติ ใช้ตรวจลำดับวันที่ |
| [22](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:22) | <code>roomNumber: string</code> | roomNumber เก็บเลขห้องเป็นข้อความ เช่น 101 ต้องใช้ชื่อนี้ให้ตรงกับ form และ v-model |
| [23](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:23) | <code>tenantName: string</code> | tenantName เก็บชื่อผู้เช่าเป็นข้อความ |
| [24](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:24) | <code>startDate: string</code> | startDate เก็บวันเริ่มสัญญาเป็นข้อความ |
| [25](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:25) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [29](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:29) | <code>export function useDormDemo() {</code> | ประกาศฟังก์ชันให้หน้าอื่นเรียกเพื่อรับ state ร่วม |
| [31](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:31) | <code>const rooms = useSharedRooms()</code> | รับ ref ห้องร่วม การเพิ่ม/แก้ห้องจึงส่งผลต่อทุกหน้าที่อ่าน state นี้ |
| [32](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:32) | <code>const bookings = useState&lt;Booking[]&gt;('demo-bookings', () =&gt; [])</code> | รับ state ชื่อ demo-bookings เป็น array ของ Booking ถ้ายังไม่มีให้เริ่มด้วย array ว่าง ฟังก์ชันลูกศร () => [] สร้างค่าเริ่มต้น |
| [33](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:33) | <code>const rentals = useState&lt;Rental[]&gt;('demo-rentals', () =&gt; [])</code> | รับ state ชื่อ demo-rentals เป็น array ของ Rental เริ่มว่างเหมือน bookings |
| [34](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:34) | <code>const activeBookings = computed(() =&gt; bookings.value.filter(booking =&gt; booking.rentalId === null))</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [35](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:35) | <code>const activeRentals = computed(() =&gt; rentals.value.filter(rental =&gt; rental.status === 'ACTIVE'))</code> | อ่านเฉพาะสัญญาปัจจุบัน ไม่ให้ประวัติเดิมกันห้องรอบใหม่ |
| [36](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:36) | <code>const closedRentals = computed(() =&gt; rentals.value.filter(rental =&gt; rental.status === 'CLOSED'))</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [41](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:41) | <code>const demoRooms = computed(() =&gt;</code> | สร้าง computed ที่คืนเลขห้องที่อนุญาต เรียกอ่านใน TS ผ่าน .value |
| [42](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:42) | <code>rooms.value</code> | อ่าน array ห้องจาก state ร่วม เพื่อกรองสถานะและดึงเลขห้องในบรรทัดถัดไป |
| [43](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:43) | <code>.filter(room =&gt; room.status === 'VACANT')</code> | คัดเฉพาะสถานะ VACANT จึงไม่เสนอห้องมีผู้เช่าหรือปรับปรุง |
| [44](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:44) | <code>.map(room =&gt; room.number),</code> | แปลง array object ห้องเป็น array เลขห้อง โดยไม่แก้ข้อมูลห้องต้นทาง |
| [45](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:45) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [48](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:48) | <code>return { rooms, bookings, rentals, activeBookings, activeRentals, closedRentals, demoRooms }</code> | รายการสัญญาที่ปิดแล้ว ใช้แสดงประวัติและตรวจวันเริ่มสัญญารอบใหม่ |
| [49](D:/Pro/dorm-management-v2/app/composables/useDormDemo.ts:49) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |

## app/composables/useRoomList.ts

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [2](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:2) | <code>import type { Booking, Rental } from '~/composables/useDormDemo'</code> | นำเข้าเฉพาะ type ของการจองและสัญญา TypeScript ลบ import นี้ตอนแปลงเป็น JavaScript |
| [3](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:3) | <code>import { computed, ref } from 'vue'</code> | นำเข้า computed สำหรับค่าที่คำนวณตามข้อมูล และ ref สำหรับค่าที่ Vue ติดตามการเปลี่ยนแปลง |
| [4](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:4) | <code>import { useState } from '#app'</code> | นำเข้า useState จาก Nuxt เพื่อเก็บข้อมูลร่วมตามชื่อ key ภายในแอป |
| [8](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:8) | <code>const roomTypes = ['พัดลม', 'แอร์'] as const</code> | เก็บประเภทห้อง as const ให้ TypeScript จำค่าที่เลือกได้เป็นพัดลมหรือแอร์ |
| [11](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:11) | <code>const roomStatuses = {</code> | เริ่ม object จับคู่รหัสสถานะกับข้อความที่ใช้แสดง |
| [13](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:13) | <code>VACANT: 'ว่าง',</code> | จับคู่รหัส VACANT กับคำแสดง ว่าง เปลี่ยนคำด้านขวาถ้าต้องการเปลี่ยนป้าย |
| [14](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:14) | <code>OCCUPIED: 'มีผู้เช่า',</code> | จับคู่รหัส OCCUPIED กับคำแสดง มีผู้เช่า |
| [15](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:15) | <code>MAINTENANCE: 'ปรับปรุง',</code> | จับคู่รหัส MAINTENANCE กับคำแสดง ปรับปรุง |
| [16](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:16) | <code>} as const</code> | จบ object และให้ TypeScript เก็บชนิดตามค่าคงที่ที่ระบุ |
| [18](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:18) | <code>type RoomType = typeof roomTypes[number]</code> | สร้างชนิดจากสมาชิกทุกตัวใน roomTypes จึงรับได้เฉพาะพัดลมหรือแอร์ |
| [19](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:19) | <code>type RoomStatus = keyof typeof roomStatuses</code> | สร้างชนิดจากชื่อ key ใน roomStatuses จึงใช้ VACANT, OCCUPIED หรือ MAINTENANCE |
| [22](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:22) | <code>interface Room {</code> | กำหนดข้อมูลที่ห้องหนึ่งรายการต้องมี ใช้ตรวจชนิดข้อมูลระหว่างเขียนโค้ด |
| [23](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:23) | <code>id: number</code> | รหัสภายในเป็นตัวเลข ต้องไม่ซ้ำ ใช้ระบุห้องที่แก้ไขและเป็น key ของแถว |
| [24](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:24) | <code>number: string</code> | เลขห้องเป็นข้อความ จึงรองรับเลขห้องที่มีตัวอักษรได้ |
| [25](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:25) | <code>type: RoomType</code> | ประเภทต้องเป็นค่าที่ RoomType อนุญาต |
| [26](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:26) | <code>rent: number</code> | ค่าเช่าเป็นตัวเลข ใช้ตรวจและจัดรูปแบบยอด |
| [27](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:27) | <code>status: RoomStatus</code> | สถานะต้องตรงกับรหัสที่ RoomStatus อนุญาต |
| [28](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:28) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [31](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:31) | <code>function emptyForm() {</code> | ประกาศฟังก์ชันสร้าง object ฟอร์มใหม่ทุกครั้งที่เรียก |
| [32](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:32) | <code>return { number: '', type: 'พัดลม' as RoomType, rent: '' as number &#124; '', status: 'VACANT' as RoomStatus }</code> | สร้างค่าเริ่มต้นฟอร์มห้อง ค่าเช่ารับตัวเลขหรือข้อความว่าง เครื่องหมาย &#124; ใน type แปลว่ารับชนิดใดชนิดหนึ่ง |
| [33](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:33) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [42](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:42) | <code>export function useSharedRooms() {</code> | ประกาศฟังก์ชันรับรายการห้องร่วม เรียกได้จากหน้าห้องพักและข้อมูลจอง/สัญญา |
| [43](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:43) | <code>return useState&lt;Room[]&gt;('demo-rooms', () =&gt; [</code> | อ่านหรือสร้าง state ชื่อ demo-rooms ด้วย array ห้องเริ่มต้น แต่ละแอปมี state ของตัวเอง |
| [44](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:44) | <code>{ id: 1, number: '101', type: 'พัดลม', rent: 2500, status: 'VACANT' },</code> | ข้อมูลห้องเริ่มต้นหนึ่งรายการ เปลี่ยน number/type/rent/status ในแถวนี้ ค่า id ต้องไม่ซ้ำกับห้องอื่น |
| [45](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:45) | <code>{ id: 2, number: '102', type: 'แอร์', rent: 3500, status: 'OCCUPIED' },</code> | ข้อมูลห้องเริ่มต้นหนึ่งรายการ เปลี่ยน number/type/rent/status ในแถวนี้ ค่า id ต้องไม่ซ้ำกับห้องอื่น |
| [46](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:46) | <code>{ id: 3, number: '103', type: 'พัดลม', rent: 2800, status: 'MAINTENANCE' },</code> | ข้อมูลห้องเริ่มต้นหนึ่งรายการ เปลี่ยน number/type/rent/status ในแถวนี้ ค่า id ต้องไม่ซ้ำกับห้องอื่น |
| [47](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:47) | <code>])</code> | ปิด array และจบการเรียก ref ที่ครอบอยู่ |
| [48](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:48) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [49](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:49) | <code>export function useRoomList() {</code> | เริ่มฟังก์ชันที่สร้างข้อมูลและฟังก์ชันจัดการรายการห้องของหน้านี้ |
| [53](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:53) | <code>const bookings = useState&lt;Booking[]&gt;('demo-bookings', () =&gt; [])</code> | รับ state ชื่อ demo-bookings เป็น array ของ Booking ถ้ายังไม่มีให้เริ่มด้วย array ว่าง ฟังก์ชันลูกศร () => [] สร้างค่าเริ่มต้น |
| [54](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:54) | <code>const rentals = useState&lt;Rental[]&gt;('demo-rentals', () =&gt; [])</code> | รับ state ชื่อ demo-rentals เป็น array ของ Rental เริ่มว่างเหมือน bookings |
| [55](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:55) | <code>const rooms = useSharedRooms()</code> | รับ ref ห้องร่วม การเพิ่ม/แก้ห้องจึงส่งผลต่อทุกหน้าที่อ่าน state นี้ |
| [56](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:56) | <code>const search = ref('')</code> | เก็บคำค้นหาที่เริ่มเป็นข้อความว่าง |
| [57](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:57) | <code>const statusFilter = ref&lt;RoomStatus &#124; ''&gt;('')</code> | เก็บสถานะตัวกรอง ค่าว่างหมายถึงทุกสถานะ |
| [58](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:58) | <code>const form = ref(emptyForm())</code> | สร้างข้อมูลฟอร์ม reactive จากค่าเริ่มต้น Vue ติดตามการเปลี่ยน field ภายในให้ |
| [60](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:60) | <code>const editingId = ref&lt;number &#124; null&gt;(null)</code> | เก็บ id ห้องที่กำลังแก้ ค่า null หมายถึงกำลังเพิ่มห้องใหม่ |
| [61](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:61) | <code>const errorMessage = ref('')</code> | เก็บข้อความข้อผิดพลาด เริ่มต้นไม่แสดงข้อความ |
| [62](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:62) | <code>const successMessage = ref('')</code> | เก็บข้อความเมื่อบันทึกห้องสำเร็จ |
| [66](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:66) | <code>const visibleRooms = computed(() =&gt; {</code> | สร้างรายการที่คำนวณใหม่เมื่อ rooms/search/statusFilter ที่อ้างถึงเปลี่ยน |
| [67](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:67) | <code>const query = search.value.trim().toLowerCase()</code> | อ่านคำค้น ตัดช่องว่างหัวท้าย แล้วเปลี่ยนตัวอักษรเป็นพิมพ์เล็ก |
| [68](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:68) | <code>return rooms.value.filter(room =&gt;</code> | คืน array ห้องที่ผ่านเงื่อนไขด้านล่าง filter ไม่ลบรายการใน rooms |
| [69](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:69) | <code>room.number.toLowerCase().includes(query)</code> | เลขห้องต้องมีคำค้นเป็นส่วนหนึ่ง คำค้นว่างจะตรงกับทุกเลขห้อง |
| [70](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:70) | <code>&amp;&amp; (!statusFilter.value &#124;&#124; room.status === statusFilter.value),</code> | และต้องไม่ได้เลือกสถานะ หรือสถานะห้องต้องตรงกับที่เลือก ! แปลว่าปฏิเสธ &#124;&#124; แปลว่าหรือ === แปลว่าเท่ากันโดยไม่แปลงชนิด |
| [71](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:71) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [72](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:72) | <code>})</code> | ปิด object และจบการเรียกฟังก์ชันที่เปิดไว้ |
| [74](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:74) | <code>function resetForm() {</code> | ฟังก์ชันล้างฟอร์มและโหมดแก้ไข เรียกเมื่อยกเลิกหรือบันทึกสำเร็จ |
| [75](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:75) | <code>form.value = emptyForm()</code> | แทนข้อมูลฟอร์มด้วย object เริ่มต้นใหม่ ช่องที่ใช้ v-model จึงถูกล้าง |
| [76](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:76) | <code>editingId.value = null</code> | เปลี่ยนกลับเป็นโหมดเพิ่มห้อง |
| [77](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:77) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [78](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:78) | <code>successMessage.value = ''</code> | ล้างข้อความสำเร็จเก่า |
| [79](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:79) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [82](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:82) | <code>function editRoom(room: Room) {</code> | รับห้องที่ผู้ใช้กดแก้ไขเข้ามาเป็น parameter ชื่อ room |
| [83](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:83) | <code>resetForm()</code> | เรียกฟังก์ชันล้างฟอร์มและข้อความเก่าก่อนทำขั้นตอนต่อไป |
| [84](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:84) | <code>editingId.value = room.id</code> | จำ id ของห้องนี้เพื่อให้ saveRoom รู้ว่าต้องอัปเดตแถวใด |
| [85](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:85) | <code>const { number, type, rent, status } = room</code> | แยกค่าหลาย field จาก room มาเป็นตัวแปร ชื่อในวงเล็บปีกกาต้องตรงกับ field |
| [86](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:86) | <code>form.value = { number, type, rent, status }</code> | คัดลอกค่าเข้า object ฟอร์มใหม่ การพิมพ์ในฟอร์มจึงยังไม่แก้รายการเดิม |
| [87](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:87) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [91](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:91) | <code>function saveRoom() {</code> | เริ่มฟังก์ชันตรวจและบันทึกห้องจาก form |
| [92](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:92) | <code>errorMessage.value = ''</code> | ล้างข้อความผิดพลาดก่อนเริ่มตรวจหรือหลังล้างฟอร์ม |
| [93](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:93) | <code>successMessage.value = ''</code> | ล้างข้อความสำเร็จเก่า |
| [94](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:94) | <code>const number = form.value.number.trim()</code> | อ่านเลขห้องจากฟอร์ม ตัดช่องว่างก่อนตรวจและบันทึก |
| [95](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:95) | <code>const rent = Number(form.value.rent)</code> | แปลงค่าเช่าเป็นตัวเลข Number เป็นฟังก์ชันแปลงชนิด |
| [97](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:97) | <code>if (!number) {</code> | ถ้าเลขห้องเป็นค่าว่างให้เข้าบล็อกนี้ |
| [98](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:98) | <code>errorMessage.value = 'กรุณากรอกเลขห้อง'</code> | ตั้งข้อความแจ้งข้อผิดพลาด ถ้าอยากเปลี่ยนคำเตือนให้แก้ข้อความในเครื่องหมายคำพูดของบรรทัดนี้ |
| [99](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:99) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [100](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:100) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [102](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:102) | <code>if (rooms.value.some(room =&gt; room.id !== editingId.value &amp;&amp; room.number.toLowerCase() === number.toLowerCase())) {</code> | ถ้ามีห้องอื่นใช้เลขเดียวกันให้เข้า if โดยยกเว้น id ที่กำลังแก้ some หยุดเมื่อเจออย่างน้อยหนึ่งรายการที่ผ่านเงื่อนไข |
| [103](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:103) | <code>errorMessage.value = 'เลขห้องนี้มีอยู่แล้ว'</code> | ตั้งข้อความแจ้งข้อผิดพลาด ถ้าอยากเปลี่ยนคำเตือนให้แก้ข้อความในเครื่องหมายคำพูดของบรรทัดนี้ |
| [104](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:104) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [105](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:105) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [107](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:107) | <code>if (!Number.isFinite(rent) &#124;&#124; rent &lt;= 0) {</code> | ปฏิเสธค่าเช่าที่ไม่ใช่ตัวเลขจำกัด หรือมีค่าน้อยกว่าหรือเท่ากับศูนย์ |
| [108](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:108) | <code>errorMessage.value = 'กรุณากรอกค่าเช่ามากกว่า 0 บาท'</code> | ตั้งข้อความแจ้งข้อผิดพลาด ถ้าอยากเปลี่ยนคำเตือนให้แก้ข้อความในเครื่องหมายคำพูดของบรรทัดนี้ |
| [109](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:109) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [110](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:110) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [112](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:112) | <code>const existingRoom = rooms.value.find(room =&gt; room.id === editingId.value)</code> | หาห้องที่กำลังแก้ไขตาม id เพื่อรักษาแถวเดิม |
| [114](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:114) | <code>if (existingRoom) {</code> | ถ้าพบห้องเดิม ให้เข้าโหมดแก้ไข |
| [115](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:115) | <code>const hasBooking = bookings.value.some(</code> | ตรวจว่ามีการจองอ้างเลขห้องเดิมอย่างน้อยหนึ่งรายการหรือไม่ |
| [116](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:116) | <code>booking =&gt; booking.roomId === existingRoom.id &amp;&amp; booking.rentalId === null,</code> | ID สัญญาที่เชื่อมกับการจอง หรือ ID สัญญาที่เลือกคืนห้อง; null หมายถึงการจองยังไม่สร้างสัญญา |
| [117](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:117) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [119](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:119) | <code>const hasRental = rentals.value.some(</code> | ตรวจว่ามีสัญญาอ้างเลขห้องเดิมอยู่หรือไม่ |
| [120](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:120) | <code>rental =&gt; rental.roomId === existingRoom.id &amp;&amp; rental.status === 'ACTIVE',</code> | อ้างห้องด้วย ID คงที่ เพื่อแยกจากเลขห้องที่อาจแก้ภายหลัง |
| [121](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:121) | <code>)</code> | จบการเรียกฟังก์ชันจากบรรทัดก่อนหน้า |
| [124](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:124) | <code>if (number !== existingRoom.number &amp;&amp; (hasBooking &#124;&#124; hasRental)) {</code> | ปฏิเสธการเปลี่ยนเลขห้องที่มีจองหรือสัญญา เพื่อไม่ให้ประวัติอ้างเลขห้องผิด |
| [125](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:125) | <code>errorMessage.value = 'ห้องนี้มีการจองหรือสัญญา จึงยังเปลี่ยนเลขห้องไม่ได้'</code> | กำหนดข้อความแจ้งข้อผิดพลาด แก้ข้อความในเครื่องหมายคำพูดเพื่อเปลี่ยนคำเตือน |
| [126](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:126) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [127](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:127) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [130](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:130) | <code>if (hasRental &amp;&amp; form.value.status !== 'OCCUPIED') {</code> | ปฏิเสธสถานะอื่นหากมีสัญญาอยู่ ต้องผ่านขั้นตอนคืนห้องก่อน |
| [131](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:131) | <code>errorMessage.value = 'ห้องนี้มีสัญญาเช่า กรุณาดำเนินการคืนห้องก่อนเปลี่ยนสถานะ'</code> | กำหนดข้อความแจ้งข้อผิดพลาด แก้ข้อความในเครื่องหมายคำพูดเพื่อเปลี่ยนคำเตือน |
| [132](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:132) | <code>return</code> | ออกจากฟังก์ชันทันที โค้ดด้านล่างในฟังก์ชันนี้จะไม่ทำงาน |
| [133](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:133) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [134](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:134) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [136](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:136) | <code>const details = { ...form.value, number, rent }</code> | คัดลอก field ทั้งหมดของ form ด้วย ... แล้วทับ number/rent ด้วยค่าที่จัดรูปแบบแล้ว |
| [138](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:138) | <code>if (existingRoom) {</code> | ถ้าพบห้องเดิม ให้เข้าโหมดแก้ไข |
| [139](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:139) | <code>Object.assign(existingRoom, details)</code> | คัดลอก field ใน details ไปทับ object ห้องเดิม Vue จะอัปเดตตารางตามค่าที่เปลี่ยน |
| [140](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:140) | <code>} else {</code> | ถ้าเงื่อนไข if ก่อนหน้าไม่ผ่าน ให้ทำบล็อกเพิ่มห้องใหม่ |
| [141](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:141) | <code>const id = Math.max(0, ...rooms.value.map(room =&gt; room.id)) + 1</code> | ดึง id ทุกห้องด้วย map หาค่าสูงสุด แล้วบวกหนึ่ง โดยมี 0 รองรับรายการว่าง |
| [142](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:142) | <code>rooms.value.push({ id, ...details })</code> | เพิ่ม object ห้องใหม่ท้าย array ตารางจะคำนวณตามข้อมูลใหม่ |
| [143](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:143) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [145](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:145) | <code>resetForm()</code> | เรียกฟังก์ชันล้างฟอร์มและข้อความเก่าก่อนทำขั้นตอนต่อไป |
| [146](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:146) | <code>successMessage.value = existingRoom ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มห้องแล้ว'</code> | ใช้เงื่อนไข ? : เลือกข้อความ ถ้าพบห้องเดิมใช้ข้อความแก้ไข มิฉะนั้นใช้ข้อความเพิ่ม |
| [147](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:147) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [150](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:150) | <code>return {</code> | เริ่ม object ที่ฟังก์ชันนี้คืนให้ผู้เรียก ใช้ใน emptyForm หรือ composable ตามตำแหน่ง |
| [151](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:151) | <code>rooms, roomTypes, roomStatuses, search, statusFilter, visibleRooms,</code> | รับรายการ ตัวเลือก คำค้น ตัวกรอง และค่าคำนวณจาก useRoomList หรือคืนค่าให้ผู้เรียกตามตำแหน่ง |
| [152](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:152) | <code>form, editingId, errorMessage, successMessage, resetForm, editRoom, saveRoom,</code> | รับหรือส่งข้อมูลฟอร์ม ข้อความ และฟังก์ชันของหน้าห้องพักตามบล็อกที่อยู่ |
| [153](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:153) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |
| [154](D:/Pro/dorm-management-v2/app/composables/useRoomList.ts:154) | <code>}</code> | ปิดกฎ CSS ของ selector ก่อนหน้า |

## nuxt.config.ts

| บรรทัด | โค้ด | อ่านว่า / จุดแก้ |
|---|---|---|
| [3](D:/Pro/dorm-management-v2/nuxt.config.ts:3) | <code>export default defineNuxtConfig({</code> | ส่ง object ตั้งค่าให้ Nuxt อ่านตอนเริ่มแอป |
| [4](D:/Pro/dorm-management-v2/nuxt.config.ts:4) | <code>compatibilityDate: '2025-07-15',</code> | วันที่อ้างอิงพฤติกรรมความเข้ากันได้ของระบบ Nuxt/Nitro ไม่ใช่วันที่แสดงบนหน้าเว็บ |
| [5](D:/Pro/dorm-management-v2/nuxt.config.ts:5) | <code>devtools: { enabled: true }</code> | เปิด Nuxt DevTools ระหว่างพัฒนา เปลี่ยน true เป็น false เมื่อต้องการปิด |
| [6](D:/Pro/dorm-management-v2/nuxt.config.ts:6) | <code>})</code> | ปิด object และจบการเรียกฟังก์ชันที่เปิดไว้ |

## จุดสำคัญของโมดูลบิลตัวอย่าง

อ่าน [บทสอนโค้ดหน้าบิล](./BILLING-CODE-LESSON.md) รวมบทอ่านสลิปและพิมพ์เอกสาร คอมเมนต์ในไฟล์ระบุหน้าที่และจุดแก้

- [แปลงเงินเป็นสตางค์หรือมิเตอร์เป็นหนึ่งในร้อยหน่วย](D:/Pro/dorm-management-v2/app/utils/demoBilling.ts:4)
- [วันครบกำหนดและการใช้วันสุดท้ายของเดือน](D:/Pro/dorm-management-v2/app/utils/demoBilling.ts:31)
- [ส่วนต่างมิเตอร์ × ราคาต่อหน่วย](D:/Pro/dorm-management-v2/app/utils/demoBilling.ts:42)
- [ค่าปรับหลังวันครบกำหนด](D:/Pro/dorm-management-v2/app/utils/demoBilling.ts:54)
- [ข้อมูลบิลและหลักฐานรูปสลิป](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:8)
- [ตรวจข้อมูลบิลก่อนบันทึก](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:65)
- [เพิ่มบิลหลังตรวจครบ](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:85)
- [หยุดค่าปรับที่วันจ่าย/ปิดสัญญา](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:96)
- [บันทึกรูปและอ้างอิงเข้าสถานะรอตรวจ](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:110)
- [ยืนยันรับเงินเต็มยอด](D:/Pro/dorm-management-v2/app/composables/useDemoBilling.ts:124)
- [แสดงยอดก่อนออกบิล](D:/Pro/dorm-management-v2/app/pages/billing.vue:15)
- [เปิดสำเนาเอกสารพร้อมยอด ณ วันที่ตรวจ](D:/Pro/dorm-management-v2/app/pages/billing.vue:34)
- [ตั้งเวลาอัปเดตวันไทย](D:/Pro/dorm-management-v2/app/pages/billing.vue:41)
- [หน้าบิลและการส่ง props ให้ component ลูก](D:/Pro/dorm-management-v2/app/pages/billing.vue:45)
- [รูปแบบหน้าบิลและการซ่อนส่วนทำงานตอนพิมพ์](D:/Pro/dorm-management-v2/app/pages/billing.vue:127)
- [รับบิล ยอด และฟังก์ชันจากหน้าแม่](D:/Pro/dorm-management-v2/app/components/BillingPaymentForm.vue:8)
- [อ่านรูปและกันผลลัพธ์เก่าทับรูปที่เลือกใหม่](D:/Pro/dorm-management-v2/app/components/BillingPaymentForm.vue:23)
- [ส่งรูปและเลขอ้างอิงเพื่อรอตรวจ](D:/Pro/dorm-management-v2/app/components/BillingPaymentForm.vue:39)
- [ยืนยันรับเงินแล้ว emit paid ให้หน้าแม่](D:/Pro/dorm-management-v2/app/components/BillingPaymentForm.vue:49)
- [เพดานขนาดรูป 2 MiB](D:/Pro/dorm-management-v2/app/utils/demoSlip.ts:10)
- [ตรวจชนิด ขนาด data URL และลายเซ็นไฟล์](D:/Pro/dorm-management-v2/app/utils/demoSlip.ts:18)
- [อ่านไฟล์และให้ browser ตรวจว่าเปิดเป็นรูปได้จริง](D:/Pro/dorm-management-v2/app/utils/demoSlip.ts:34)
- [คัดลอกยอดเอกสารและกันใบเสร็จก่อนจ่าย](D:/Pro/dorm-management-v2/app/utils/demoBillingDocument.ts:13)
- [เปิดหน้าต่างพิมพ์หรือบันทึก PDF](D:/Pro/dorm-management-v2/app/components/BillingDocument.vue:7)
- [หัวเอกสาร ตารางยอด และสถานะรับเงิน](D:/Pro/dorm-management-v2/app/components/BillingDocument.vue:10)
- [รูปแบบเอกสารและ CSS พิมพ์ A5](D:/Pro/dorm-management-v2/app/components/BillingDocument.vue:44)

## จุดสำคัญของหน้ารายจ่าย

อ่านฟังก์ชันตามงานจริงที่ [บทสอนรายจ่าย](./EXPENSES-CODE-LESSON.md)

- [ตัวเลือกหมวดและจุดเพิ่มหมวดใหม่](D:/Pro/dorm-management-v2/app/utils/demoExpenses.ts:5)
- [ตรวจฟิลด์ เงิน วันที่ และหลักฐาน](D:/Pro/dorm-management-v2/app/utils/demoExpenses.ts:55)
- [สร้างรหัสและรายการรออนุมัติ](D:/Pro/dorm-management-v2/app/utils/demoExpenses.ts:75)
- [แก้พร้อมตรวจ revision และเก็บประวัติ](D:/Pro/dorm-management-v2/app/utils/demoExpenses.ts:82)
- [state รายจ่ายร่วมและฟอร์ม](D:/Pro/dorm-management-v2/app/composables/useDemoExpenses.ts:15)
- [ค้นหา/กรอง/เรียงรายการ](D:/Pro/dorm-management-v2/app/composables/useDemoExpenses.ts:30)
- [คัดลอกรายการเข้าแบบฟอร์ม](D:/Pro/dorm-management-v2/app/composables/useDemoExpenses.ts:43)
- [ประสานเพิ่มหรือแก้ก่อนเปลี่ยน state](D:/Pro/dorm-management-v2/app/composables/useDemoExpenses.ts:50)
- [อ่านรูปและกันผลอ่านเก่าทับฟอร์มใหม่](D:/Pro/dorm-management-v2/app/pages/expenses.vue:24)
- [รอรูปผ่านก่อนบันทึก](D:/Pro/dorm-management-v2/app/pages/expenses.vue:38)
- [ฟอร์ม การ์ดหลักฐาน และประวัติ](D:/Pro/dorm-management-v2/app/pages/expenses.vue:46)
- [รูปแบบหน้าและการ์ดรองรับหน้าจอแคบ](D:/Pro/dorm-management-v2/app/pages/expenses.vue:125)

- [ตรวจผลพิจารณาและเก็บผู้พิจารณา/เวลา/ประวัติ](D:/Pro/dorm-management-v2/app/utils/demoExpenses.ts:97)

- [ประสานผลพิจารณากับ state และคืนผลสำเร็จ/ไม่สำเร็จ](D:/Pro/dorm-management-v2/app/composables/useDemoExpenses.ts:69)

## จุดสำคัญของหน้าอนุมัติ

อ่านหน้าที่ฟังก์ชันและการเชื่อมข้อมูลใน [บทสอนรายจ่าย](./EXPENSES-CODE-LESSON.md)

- [รับรายการร่วมและฟังก์ชันจาก useDemoExpenses](D:/Pro/dorm-management-v2/app/pages/approvals.vue:10)
- [คัดรายการรอพิจารณา](D:/Pro/dorm-management-v2/app/pages/approvals.vue:13)
- [คัดรายการที่บันทึกผลแล้ว](D:/Pro/dorm-management-v2/app/pages/approvals.vue:17)
- [เปิดตรวจพร้อมสำเนาและ revision](D:/Pro/dorm-management-v2/app/pages/approvals.vue:25)
- [ปิดฟอร์มโดยไม่เปลี่ยนรายจ่าย](D:/Pro/dorm-management-v2/app/pages/approvals.vue:34)
- [ส่งผลไปตรวจ/บันทึกและปิดเมื่อสำเร็จ](D:/Pro/dorm-management-v2/app/pages/approvals.vue:40)
- [ปุ่ม ฟอร์ม หลักฐาน และผลพิจารณา](D:/Pro/dorm-management-v2/app/pages/approvals.vue:53)
- [รูปแบบการ์ดและช่องกรอก](D:/Pro/dorm-management-v2/app/pages/approvals.vue:117)
