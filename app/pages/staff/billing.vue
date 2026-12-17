<script setup lang="ts">
// หน้า /billing มี 3 ส่วน: script ควบคุมหน้า, template แสดงผล, style scoped จัดหน้าตาเฉพาะหน้านี้
// computed คำนวณตามข้อมูลที่เปลี่ยน; ref เก็บค่าของหน้า; onMounted/onUnmounted ดูแล timer
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useDemoBilling, type DemoInvoice } from '~/composables/useDemoBilling'
import { money, thaiToday } from '~/utils/demoBilling'
import BillingPaymentForm from '~/components/BillingPaymentForm.vue'
import BillingDocument from '~/components/BillingDocument.vue'
import { createBillingDocument, type BillingDocumentKind, type DemoBillingDocument } from '~/utils/demoBillingDocument'

// รับข้อมูล/กฎจาก composable: เปลี่ยนสูตรหรือเงื่อนไขบันทึกให้แก้ useDemoBilling.ts หรือ utils/demoBilling.ts
const { invoices, settings, today, form, activeRentals, errorMessage, successMessage, draft, fillMeters, issueInvoice, voidInvoice, fee, total, submitProof, receivePayment } = useDemoBilling()
// computed เรียก draft ใหม่เมื่อค่าที่อ่านเปลี่ยน จึงเห็นยอดทันทีโดยยังไม่ได้ออกบิล
// catch ตรงนี้ใช้แสดงเหตุที่ฟอร์มยังไม่ครบ; กดบันทึกจริง issueInvoice จะตรวจซ้ำอีกครั้ง
const preview = computed(() => {
  try { return { data: draft(), error: '' } }
  catch (error) { return { data: null, error: (error as Error).message } }
})
const selectedId = ref<number | null>(null)
const voidTargetId = ref<number | null>(null)
const voidReason = ref('')
// selectedId เลือกบิล ส่วนฟอร์มรับเงิน/อ่านรูปแยกอยู่ใน BillingPaymentForm.vue
const paymentSuccess = ref('')
const document = ref<DemoBillingDocument | null>(null)
const selectedInvoice = computed(() => invoices.value.find(item => item.id === selectedId.value))
// ปุ่มรับชำระของการ์ดแต่ละใบส่ง invoice มาที่นี่ เพื่อเปิดฟอร์มและเติมยอดเต็มล่าสุดเป็นบาท
function selectPayment(invoice: DemoInvoice) {
  today.value = thaiToday()
  selectedId.value = invoice.id
  voidTargetId.value = null
  paymentSuccess.value = ''
}
function startVoid(invoice: DemoInvoice) {
  voidTargetId.value = invoice.id
  voidReason.value = ''
  selectedId.value = null
}
function confirmVoid(id: number) {
  if (voidInvoice(id, voidReason.value)) {
    voidTargetId.value = null
    voidReason.value = ''
  }
}
function paymentReceived() {
  selectedId.value = null
  paymentSuccess.value = 'บันทึกรับชำระเต็มยอดตัวอย่างแล้ว'
}
function openDocument(invoice: DemoInvoice, kind: BillingDocumentKind) {
  // เก็บยอด ณ ตอนเปิด preview ไม่ให้ยอดเปลี่ยนกลางการอ่านเอกสารเมื่อวันหรือข้อมูลบิลเปลี่ยน
  today.value = thaiToday()
  document.value = createBillingDocument(invoice, kind, fee(invoice), today.value)
}
let clock: ReturnType<typeof setInterval> | undefined
// เริ่ม timer เมื่อหน้าอยู่ในเบราว์เซอร์เท่านั้น; 60_000 คือ 60 วินาที จุดแก้ความถี่อัปเดตวัน
onMounted(() => { today.value = thaiToday(); clock = setInterval(() => { today.value = thaiToday() }, 60_000) })
onUnmounted(() => { if (clock) clearInterval(clock) }) // ออกจากหน้าแล้วหยุด timer ไม่ให้ค้างสะสม
</script>

<template>
  <!-- เปลี่ยนชื่อหัวข้อ/คำอธิบายได้ที่ข้อความด้านล่าง ส่วน class เชื่อมกับ style scoped ท้ายไฟล์ -->
  <main class="billing-page">
    <BillingDocument v-if="document" :document="document" @close="document = null" />
    <!-- เวลาพิมพ์ซ่อนส่วนทำงาน เหลือเฉพาะเอกสารที่เลือก; การปิด preview ไม่แก้ไขบิล -->
    <div class="screen-content" :class="{ 'document-open': document }">
      <header class="page-header">
        <div>
          <h1>ออกบิลและรับชำระ</h1>
          <p class="subtitle">วันนี้ตามไทย {{ today }} · ค่าเช่า Pro-rate ตามวันจริง · ค่าปรับสูงสุด 30 วัน</p>
        </div>
        <p class="count-pill">บิลทั้งหมด {{ invoices.length }} ใบ</p>
      </header>
    <!-- submit.prevent กันโหลดหน้าใหม่แล้วเรียก issueInvoice; ถ้ากดแล้วเงียบ ให้ตรวจ required/min/step ก่อน -->
    <section class="panel" aria-labelledby="billing-form-title">
      <h2 id="billing-form-title">ออกบิลรายเดือน</h2>
    <form @submit.prevent="issueInvoice">
      <!-- ค่าที่กรอกในหน้านี้ใช้กับบิลใหม่; useDemoBilling จะคัดลอกอัตราไปเก็บในบิลตอนออกบิล -->
      <fieldset>
        <legend>ค่าบิลของหอนี้</legend>
        <label>วันครบกำหนดในเดือนถัดไป (1–31)<input v-model="settings.dueDay" type="number" min="1" max="31" step="1" required></label>
        <label>ราคาน้ำต่อหน่วย (บาท)<input v-model="settings.waterRate" type="number" min="0" step="0.01" required></label>
        <label>ราคาไฟต่อหน่วย (บาท)<input v-model="settings.electricityRate" type="number" min="0" step="0.01" required></label>
        <label>ค่าปรับล่าช้าต่อวัน (บาท)<input v-model="settings.dailyFee" type="number" min="0" step="0.01" required></label>
      </fieldset>
      <fieldset>
        <legend>ข้อมูลออกบิล</legend>
        <!-- :value ส่ง ID แบบตัวเลข ต่างจากเลขห้อง; @change เรียก fillMeters เพื่อเติมเลขมิเตอร์จากบิลล่าสุด -->
        <label>สัญญาปัจจุบัน<select v-model="form.rentalId" required @change="fillMeters">
          <option value="" disabled>เลือกสัญญา</option>
          <option v-for="rental in activeRentals" :key="rental.id" :value="rental.id">#{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</option>
        </select></label>
        <label>รอบบิล<input v-model="form.period" type="month" min="2000-01" required></label>
        <label>มิเตอร์น้ำก่อน<input v-model="form.waterBefore" type="number" min="0" step="0.01" required></label>
        <label>มิเตอร์น้ำหลัง<input v-model="form.waterAfter" type="number" min="0" step="0.01" required></label>
        <label>มิเตอร์ไฟก่อน<input v-model="form.electricityBefore" type="number" min="0" step="0.01" required></label>
        <label>มิเตอร์ไฟหลัง<input v-model="form.electricityAfter" type="number" min="0" step="0.01" required></label>
      </fieldset>
      <p v-if="!activeRentals.length" class="alert-box warn">
        ยังไม่มีสัญญาปัจจุบัน <NuxtLink to="/staff/rentals">ไปสร้างสัญญา</NuxtLink>
      </p>
      <!-- v-if แสดงยอดเมื่อ draft ผ่านทั้งหมด; ถ้าเพิ่มรายการเงิน ต้องเพิ่มทั้งสูตร ข้อมูลบิล และจุดแสดงนี้ -->
      <section v-if="preview.data" aria-label="ตรวจยอดก่อนออกบิล">
        <h2>ตรวจยอดก่อนออกบิล</h2>
        <p>ครบกำหนด {{ preview.data.dueDate }} · เริ่มค่าปรับวันถัดไป วันละ {{ money(preview.data.dailyFeeCents) }}</p>
        <p>ค่าเช่า {{ money(preview.data.rentCents) }}<span v-if="preview.data.rentDays && preview.data.rentDaysInMonth && preview.data.rentDays < preview.data.rentDaysInMonth"> ({{ preview.data.rentDays }}/{{ preview.data.rentDaysInMonth }} วัน)</span> · น้ำ {{ money(preview.data.water.amountCents) }} · ไฟ {{ money(preview.data.electricity.amountCents) }}</p>
        <strong>รวมก่อนค่าปรับ {{ money(preview.data.baseCents) }}</strong>
      </section>
      <p v-else-if="form.rentalId" role="status" class="alert-box warn">{{ preview.error }}</p>
      <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
      <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>
      <!-- :disabled เป็นตัวช่วยผู้ใช้ ส่วน validation จริงของต้นแบบอยู่ใน draft ซึ่ง issueInvoice เรียกซ้ำ -->
      <div class="actions">
        <button type="submit" class="primary-btn" :disabled="!preview.data">ออกบิลตัวอย่าง</button>
      </div>
    </form>
    </section>

        <section class="table-panel" aria-labelledby="billing-list-title">
      <div class="table-toolbar">
        <div class="toolbar-title">
          <h2 id="billing-list-title">รายการบิล</h2>
          <span class="toolbar-count">{{ invoices.length }}</span>
        </div>
      </div>
      <p v-if="!invoices.length" class="empty-table">ยังไม่มีบิล เลือกสัญญาและกรอกมิเตอร์เพื่อออกบิลแรก</p>
    <div v-else class="invoice-list">
      <!-- v-for สร้างการ์ดจากบิลทั้งหมด ใช้ ID บิลเป็น key เพื่อไม่สลับรายการของคนละสัญญา -->
      <article v-for="invoice in invoices" :key="invoice.id" :aria-label="`บิล #${invoice.id}`">
        <h3>บิล #{{ invoice.id }} · {{ invoice.kind === 'CHECKOUT_FINAL' ? 'ยอดคืนห้อง' : 'รอบ' }} · ห้อง {{ invoice.roomNumber }} · {{ invoice.period }}</h3>
        <p>{{ invoice.tenantName }} · สัญญา #{{ invoice.rentalId }} · ครบกำหนด {{ invoice.dueDate }}</p>
        <p v-if="invoice.rentCents > 0">ค่าเช่า {{ money(invoice.rentCents) }}<span v-if="invoice.rentDays && invoice.rentDaysInMonth && invoice.rentDays < invoice.rentDaysInMonth"> ({{ invoice.rentDays }}/{{ invoice.rentDaysInMonth }} วัน)</span></p>
        <p v-if="invoice.securityDueCents > 0">เงินประกันที่ยังขาด {{ money(invoice.securityDueCents) }}</p>
        <p>น้ำ {{ invoice.water.before / 100 }} → {{ invoice.water.after / 100 }} = {{ (invoice.water.after - invoice.water.before) / 100 }} หน่วย × {{ money(invoice.water.rateCents) }} = {{ money(invoice.water.amountCents) }}</p>
        <p>ไฟ {{ invoice.electricity.before / 100 }} → {{ invoice.electricity.after / 100 }} = {{ (invoice.electricity.after - invoice.electricity.before) / 100 }} หน่วย × {{ money(invoice.electricity.rateCents) }} = {{ money(invoice.electricity.amountCents) }}</p>
        <p v-if="invoice.damageCents > 0">ค่าเสียหาย {{ money(invoice.damageCents) }}</p>
        <p v-if="invoice.otherCents > 0">ค่าใช้จ่ายอื่น {{ money(invoice.otherCents) }}</p>
        <p>ค่าปรับ {{ money(fee(invoice)) }} · <strong>รวม {{ money(total(invoice)) }}</strong></p>
        <!-- สถานะบิลคืนห้องแยกยอดที่ใช้ประกันออกจากยอดที่รอรับชำระในหน้านี้ -->
                <p>
          สถานะ:
          <span
            class="status-pill"
            :data-tone="invoice.voided ? 'muted' : (invoice.payment || invoice.checkoutSettlement?.remainingCents === 0) ? 'active' : (invoice.proof || invoice.checkoutSettlement) ? 'warn' : 'overdue'"
          >
            {{ invoice.voided ? 'ยกเลิกแล้ว (ออกฉบับแทนได้)' : invoice.payment ? 'รับชำระแล้ว' : invoice.checkoutSettlement?.remainingCents === 0 ? 'ปิดยอดด้วยเงินประกัน' : invoice.checkoutSettlement ? 'รอชำระที่หน้าออกบิล' : invoice.proof ? 'รอตรวจหลักฐานโอน' : 'ยังไม่ชำระ' }}
          </span>
        </p>
        <p v-if="invoice.voided">เหตุผลยกเลิก: {{ invoice.voided.reason }} · {{ invoice.voided.voidedAt }}</p>
        <p v-if="invoice.checkoutSettlement">ยอดก่อนหัก {{ money(invoice.checkoutSettlement.settledCents) }} · ใช้ประกัน {{ money(invoice.checkoutSettlement.depositAppliedCents) }} · รับแล้ว {{ money(invoice.checkoutSettlement.cashCollectedCents) }} · คงค้าง {{ money(invoice.checkoutSettlement.remainingCents) }} · {{ invoice.checkoutSettlement.evidenceRef }}</p>
        <p v-if="invoice.proof">อ้างอิงหลักฐานตัวอย่าง: {{ invoice.proof.reference }}</p>
        <details v-if="invoice.proof?.image">
          <summary>ดูรูปสลิปบิล #{{ invoice.id }}</summary>
          <img class="slip-image" :src="invoice.proof.image.dataUrl" :alt="`รูปสลิปบิล #${invoice.id}`">
        </details>
        <p v-if="invoice.payment">รับ {{ invoice.payment.method === 'CASH' ? 'เงินสด' : 'เงินโอน' }} · {{ invoice.payment.paidAt }}</p>
                <div class="card-actions">
          <template v-if="!invoice.payment && !invoice.voided">
            <button v-if="!invoice.checkoutSettlement || invoice.checkoutSettlement.remainingCents > 0" type="button" class="row-btn" @click="selectPayment(invoice)">รับชำระบิล #{{ invoice.id }}</button>
            <button v-if="!invoice.checkoutSettlement" type="button" class="row-btn" @click="startVoid(invoice)">ยกเลิกบิล #{{ invoice.id }}</button>
          </template>
          <button v-if="!invoice.voided" type="button" class="row-btn" @click="openDocument(invoice, 'INVOICE')">ดูใบแจ้งหนี้ #{{ invoice.id }}</button>
          <button v-if="invoice.payment" type="button" class="row-btn" @click="openDocument(invoice, 'RECEIPT')">ดูใบเสร็จ #{{ invoice.id }}</button>
        </div>
        <form v-if="voidTargetId === invoice.id" class="cancel-box" @submit.prevent="confirmVoid(invoice.id)">
          <label>เหตุผลยกเลิกบิล #{{ invoice.id }}
            <input v-model="voidReason" type="text" minlength="3" maxlength="300" required placeholder="เช่น กรอกเลขมิเตอร์ผิด">
          </label>
          <div class="cancel-actions">
            <button type="submit" class="danger-btn">ยืนยันยกเลิกบิล</button>
            <button type="button" class="secondary-btn" @click="voidTargetId = null">ปิด</button>
          </div>
        </form>
      </article>
    </div>
    </section>
        <p v-if="paymentSuccess" role="status" class="alert-box ok">{{ paymentSuccess }}</p>
    <!-- ส่งฟังก์ชันบันทึกให้ลูก; paid/close/refresh คือเหตุการณ์ที่ลูกส่งกลับมาให้หน้าแม่จัดการ -->
    <BillingPaymentForm v-if="selectedInvoice && !selectedInvoice.payment" :key="selectedInvoice.id"
      :invoice="selectedInvoice" :total-cents="total(selectedInvoice)" :submit-proof="submitProof" :receive-payment="receivePayment"
      @close="selectedId = null" @paid="paymentReceived" @refresh="today = thaiToday()" />
    </div>
  </main>
</template>

<style scoped>
/* จุดแก้ความกว้างหน้า: max-width; ระยะรอบหน้า: padding; scoped จำกัด selector ไว้เฉพาะหน้านี้ */
.billing-page { max-width: 72rem; color: var(--ink); }
.screen-content { display: grid; gap: 1.25rem; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: #525252; font-variant-numeric: tabular-nums; }
article {
   background: var(--surface);
    border: 1px solid var(--border); 
    border-radius: .85rem;
     padding: 1.25rem;
      margin-block: 1rem;
     }
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }

.alert-box { margin: .85rem 0 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.alert-box.warn { background: var(--warn-bg); color: var(--warn-ink); }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
fieldset {
   min-width: 0;
    display: grid;
     grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
      gap: .85rem;
       margin-block: 1rem; padding: 1rem;
        border: 1px solid var(--border);
         border-radius: .65rem;
         }
legend { padding-inline: .4rem; font-weight: 600; font-size: .92rem; }
label { min-width: 0; display: grid; gap: .35rem; font-size: .86rem; font-weight: 500; align-content: start; }
input, select { width: 100%; box-sizing: border-box; min-height: 2.75rem; background: var(--surface); color: var(--ink); }
input, select, button { min-width: 0; padding: .55rem .75rem; font: inherit; border: 1px solid var(--border); border-radius: .55rem; }
button { cursor: pointer; margin: .25rem; transition: background-color 150ms; }
button:active { transform: scale(.98); }
button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
button:disabled { cursor: not-allowed; opacity: .55; }
.actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
.primary-btn { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; margin: 0; padding: .5rem 1.05rem; border: 0; border-radius: .6rem; background: var(--cta); color: #ffffff; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; }
.primary-btn:hover:not(:disabled) { background: var(--cta-hover); }
.primary-btn:disabled { opacity: .45; cursor: not-allowed; }
.table-panel { overflow: hidden; background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; }
.table-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
.toolbar-title { display: flex; align-items: center; gap: .5rem; }
.toolbar-title h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.toolbar-count { padding: .1rem .55rem; border-radius: 999px; background: var(--divider); color: #525252; font-size: .78rem; font-weight: 600; font-variant-numeric: tabular-nums; }
.empty-table { margin: 0; padding: 1.75rem 1.25rem; text-align: center; color: var(--muted); font-size: .9rem; }
article { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; } /* ตัดข้อความยาวและให้ตัวเลขมีความกว้างสม่ำเสมอ */
.invoice-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 23rem), 1fr)); gap: 1rem; padding: 1.25rem; }
.slip-image { display: block; max-width: 100%; max-height: 24rem; object-fit: contain; }
.status-pill { display: inline-block; padding: .16rem .55rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='active'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='warn'] { background: var(--warn-bg); color: var(--warn-ink); }
.status-pill[data-tone='overdue'] { background: var(--danger-bg); color: var(--danger-ink); }
.status-pill[data-tone='muted'] { background: var(--divider); color: #525252; }
.card-actions,
.cancel-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .75rem; }
.row-btn,
.secondary-btn,
.danger-btn { display: inline-flex; align-items: center; min-height: 2.35rem; margin: 0; padding: .35rem .8rem; border-radius: .6rem; font: inherit; font-size: .84rem; font-weight: 600; cursor: pointer; }
.row-btn,
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.row-btn:hover,
.secondary-btn:hover { background: var(--bg); border-color: var(--ink); }
.danger-btn { border: 0; background: var(--danger-ink); color: #ffffff; }
.danger-btn:hover { opacity: .9; }
.cancel-box { margin-top: .75rem; padding: .9rem; border: 1px solid var(--border); border-radius: .75rem; background: var(--bg); display: grid; gap: .65rem; }
@media print {
  .screen-content.document-open { display: none; }
  .billing-page { max-width: none; margin: 0; padding: 0; }
  :global(.nuxt-devtools-anchor) { display: none !important; }
}
</style>
