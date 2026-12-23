<script setup lang="ts">
import { computed, ref } from 'vue'
import { useDemoAuth } from '~/composables/useDemoAuth'
import { useDemoBilling, type DemoInvoice } from '~/composables/useDemoBilling'
import { useDormDemo } from '~/composables/useDormDemo'
import { money, thaiToday } from '~/utils/demoBilling'
import { createBillingDocument, type BillingDocumentKind, type DemoBillingDocument } from '~/utils/demoBillingDocument'
import { readDemoSlip, type DemoSlip } from '~/utils/demoSlip'
import BillingDocument from '~/components/BillingDocument.vue'

const { currentUser } = useDemoAuth()
const { activeRentals } = useDormDemo()
const { invoices, today, fee, total, submitProof } = useDemoBilling()

// หาสัญญาเช่าปัจจุบันที่ผูกกับบัญชีผู้เช่าคนนี้เท่านั้น
const myRental = computed(() =>
  currentUser.value?.role === 'TENANT' && currentUser.value.rentalId
    ? activeRentals.value.find(item => item.id === currentUser.value?.rentalId) ?? null
    : null,
)

// กรองเห็นเฉพาะบิลที่ไม่ถูกยกเลิกของสัญญาตัวเอง (ห้ามเห็นห้องอื่น)
const myInvoices = computed(() =>
  myRental.value
    ? invoices.value.filter(bill => bill.rentalId === myRental.value?.id && !bill.voided)
    : [],
)
const proofTargetId = ref<number | null>(null)
const proofReference = ref('')
const proofImage = ref<DemoSlip | null>(null)
const document = ref<DemoBillingDocument | null>(null)
const errorMessage = ref('')
const successMessage = ref('')

async function selectSlipFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    proofImage.value = await readDemoSlip(file)
    errorMessage.value = ''
  } catch (error) {
    proofImage.value = null
    errorMessage.value = (error as Error).message
    input.value = ''
  }
}

function sendProof(invoiceId: number) {
  errorMessage.value = ''
  successMessage.value = ''
  if (!proofImage.value) {
    errorMessage.value = 'กรุณาแนบรูปสลิปก่อนส่งหลักฐาน'
    return
  }
  try {
    submitProof(invoiceId, proofReference.value, proofImage.value)
    successMessage.value = `ส่งสลิปบิล #${invoiceId} แล้ว รอผู้ดูแลตรวจเงินเข้า`
    proofTargetId.value = null
    proofReference.value = ''
    proofImage.value = null
  } catch (error) {
    errorMessage.value = (error as Error).message
  }
}

function openDocument(invoice: DemoInvoice, kind: BillingDocumentKind) {
  today.value = thaiToday()
  document.value = createBillingDocument(invoice, kind, fee(invoice), today.value)
}
</script>
 
<template>
  <main class="my-billing-page">
    <BillingDocument v-if="document" :document="document" :allow-print="false" @close="document = null" />

    <div class="screen-content" :class="{ 'document-open': document }">
      <header class="page-header">
        <div>
          <h1>ยอดค่าเช่าของฉัน</h1>
          <p class="subtitle">ตรวจสอบบิลรายเดือน ดาวน์โหลดใบแจ้งหนี้/ใบเสร็จ และแนบสลิปโอนเงิน</p>
        </div>
        <div v-if="myRental" class="header-pills">
          <p class="count-pill">ห้อง {{ myRental.roomNumber }} · สัญญา #{{ myRental.id }}</p>
          <p class="count-pill">{{ myInvoices.length }} บิล</p>
        </div>
      </header>

      <p v-if="!currentUser || currentUser.role !== 'TENANT'" role="alert" class="alert-box error">
        หน้านี้สำหรับผู้เช่าเท่านั้น (<NuxtLink to="/login">เข้าสู่ระบบ</NuxtLink>)
      </p>
      <p v-else-if="!myRental" role="alert" class="alert-box warn">
        บัญชีนี้ยังไม่ได้ผูกกับสัญญาเช่าปัจจุบัน (กรุณาติดต่อผู้ดูแลที่หน้าจัดการบัญชีผู้ใช้)
      </p>

      <template v-else>
        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>
                <section class="panel" aria-label="รายการบิลของฉัน">
          <div class="card-head">
            <h2>รายการบิล · {{ myRental.tenantName }}</h2>
            <span class="count-pill">{{ myInvoices.length }} บิล</span>
          </div>
          <p v-if="!myInvoices.length" class="empty">ยังไม่มีบิลของสัญญาคุณ</p>
          <div v-else class="card-list">
            <article v-for="invoice in myInvoices" :key="invoice.id" class="sub-card">
              <div class="card-head">
                <h3>บิล #{{ invoice.id }} · รอบ {{ invoice.period }}</h3>
                <span
                  class="status-pill"
                  :data-tone="invoice.payment ? 'ok' : invoice.proof ? 'warn' : 'danger'"
                >
                  {{ invoice.payment ? 'รับชำระแล้ว' : invoice.proof ? 'รอผู้ดูแลตรวจสลิป' : 'ยังไม่ชำระ' }}
                </span>
              </div>
              <p class="detail-line">
                ยอดรวม <strong class="amount">{{ money(total(invoice)) }}</strong>
                <template v-if="fee(invoice) > 0"> (รวมค่าปรับ {{ money(fee(invoice)) }})</template>
              </p>
              <p class="hint">ครบกำหนดชำระ {{ invoice.dueDate }}</p>

              <div class="actions">
                <button
                  v-if="!invoice.payment && !invoice.proof && (!invoice.checkoutSettlement || invoice.checkoutSettlement.remainingCents > 0)"
                  type="button"
                  class="primary-btn"
                  @click="proofTargetId = invoice.id; proofReference = ''; proofImage = null"
                >
                  แนบสลิปโอนเงิน
                </button>
                <button type="button" class="secondary-btn" @click="openDocument(invoice, 'INVOICE')">ดูใบแจ้งหนี้</button>
                <button v-if="invoice.payment" type="button" class="secondary-btn" @click="openDocument(invoice, 'RECEIPT')">ดูใบเสร็จ</button>
              </div>

              <form v-if="proofTargetId === invoice.id" class="slip-form" @submit.prevent="sendProof(invoice.id)">
                <div class="fields">
                  <label class="field">
                    <span>เลขอ้างอิงการโอน</span>
                    <input v-model="proofReference" minlength="3" maxlength="200" placeholder="เช่น เลขรายการบนสลิป" required>
                  </label>
                  <label class="field">
                    <span>รูปสลิป (PNG/JPEG/WebP ไม่เกิน 2 MiB)</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" required @change="selectSlipFile">
                  </label>
                </div>
                <p v-if="proofImage" class="hint">เลือกรูปแล้ว: {{ proofImage.name }}</p>
                <div class="actions">
                  <button type="submit" class="primary-btn">ส่งสลิปให้ผู้ดูแลตรวจ</button>
                  <button type="button" class="secondary-btn" @click="proofTargetId = null">ยกเลิก</button>
                </div>
              </form>
            </article>
          </div>
        </section>
      </template>
    </div>
  </main>
</template>

<style scoped>
/* โครงสร้างหลักและส่วนหัว */
.my-billing-page { max-width: 72rem; color: var(--ink); }
.screen-content { display: grid; gap: 1.25rem; }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.header-pills { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }

/* กล่องเนื้อหา การ์ดบิล และกล่องแจ้งเตือน */
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.card-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: .85rem; }
.sub-card { display: grid; gap: .55rem; align-content: start; padding: 1rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); overflow-wrap: anywhere; }
.sub-card h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.detail-line { margin: 0; font-size: .88rem; font-variant-numeric: tabular-nums; }
.amount { font-size: 1rem; }
.hint { margin: 0; font-size: .84rem; color: var(--muted); }
.empty { margin: 0; padding: 1.25rem; border: 1px dashed var(--border); border-radius: .85rem; background: var(--bg); color: var(--muted); font-size: .88rem; text-align: center; }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
.alert-box.warn { background: var(--warn-bg); color: var(--warn-ink); }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.status-pill { display: inline-block; padding: .16rem .6rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='ok'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='warn'] { background: var(--warn-bg); color: var(--warn-ink); }
.status-pill[data-tone='danger'] { background: var(--danger-bg); color: var(--danger-ink); }

/* ปุ่มกดและฟอร์มแนบสลิป */
.actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.primary-btn,
.secondary-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .6rem; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
.slip-form { display: grid; gap: .75rem; margin-top: .25rem; padding: .9rem; border: 1px solid var(--border); border-radius: .65rem; background: var(--surface); }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .75rem; }
.field { display: grid; min-width: 0; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field input { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }

@media print {
  .screen-content.document-open { display: none; }
  .my-billing-page { max-width: none; margin: 0; padding: 0; }
}
</style>