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
    <BillingDocument v-if="document" :document="document" @close="document = null" />

    <div class="screen-content" :class="{ 'document-open': document }">
      <NuxtLink to="/login">สลับบัญชี / ออกจากระบบ</NuxtLink>
      <h1>ยอดค่าเช่าของฉัน</h1>

      <p v-if="!currentUser || currentUser.role !== 'TENANT'" role="alert">
        หน้านี้สำหรับผู้เช่าเท่านั้น (<NuxtLink to="/login">เข้าสู่ระบบ</NuxtLink>)
      </p>
      <p v-else-if="!myRental" role="alert">
        บัญชีนี้ยังไม่ได้ผูกกับสัญญาเช่าปัจจุบัน (กรุณาติดต่อผู้ดูแลที่หน้าจัดการบัญชีผู้ใช้)
      </p>

      <template v-else>
        <p>ห้อง <strong>{{ myRental.roomNumber }}</strong> · {{ myRental.tenantName }} · สัญญา #{{ myRental.id }}</p>
        <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status">{{ successMessage }}</p>

        <p v-if="!myInvoices.length">ยังไม่มีบิลของสัญญาคุณ</p>
        <article v-for="invoice in myInvoices" :key="invoice.id" class="panel">
          <h2>บิล #{{ invoice.id }} · รอบ {{ invoice.period }}</h2>
          <p>ครบกำหนด {{ invoice.dueDate }} · ค่าปรับ {{ money(fee(invoice)) }} · <strong>รวม {{ money(total(invoice)) }}</strong></p>
          <p>สถานะ: {{ invoice.payment ? 'รับชำระแล้ว' : invoice.proof ? 'ส่งสลิปแล้ว (รอผู้ดูแลตรวจ)' : 'ยังไม่ชำระ' }}</p>

          <button
            v-if="!invoice.payment && !invoice.proof && (!invoice.checkoutSettlement || invoice.checkoutSettlement.remainingCents > 0)"
            type="button"
            @click="proofTargetId = invoice.id; proofReference = ''; proofImage = null"
          >
            แนบสลิปโอนเงิน
          </button>
          <button type="button" @click="openDocument(invoice, 'INVOICE')">ดูใบแจ้งหนี้</button>
          <button v-if="invoice.payment" type="button" @click="openDocument(invoice, 'RECEIPT')">ดูใบเสร็จ</button>

          <form v-if="proofTargetId === invoice.id" class="slip-form" @submit.prevent="sendProof(invoice.id)">
            <label>เลขอ้างอิงการโอน<input v-model="proofReference" minlength="3" maxlength="200" required></label>
            <label>รูปสลิป (PNG/JPEG/WebP ไม่เกิน 2 MiB)<input type="file" accept="image/png,image/jpeg,image/webp" required @change="selectSlipFile"></label>
            <p v-if="proofImage">เลือกรูปแล้ว: {{ proofImage.name }}</p>
            <button type="submit">ส่งสลิปให้ผู้ดูแลตรวจ</button>
            <button type="button" @click="proofTargetId = null">ยกเลิก</button>
          </form>
        </article>
      </template>
    </div>
  </main>
</template>

<style scoped>
.my-billing-page { max-width: 52rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }
.panel { border: 1px solid #cbd5e1; border-radius: .75rem; padding: 1rem; margin-block: 1rem; }
.slip-form { margin-top: .75rem; padding-top: .75rem; border-top: 1px dashed #94a3b8; }
label { display: grid; gap: .4rem; margin-block: .5rem; }
input, button { padding: .6rem; font: inherit; border: 1px solid #64748b; border-radius: .35rem; box-sizing: border-box; }
input { width: 100%; }
button { cursor: pointer; margin-right: .5rem; }
[role="alert"] { color: #b91c1c; }
@media print { .screen-content.document-open { display: none; } }
</style>