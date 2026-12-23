<script setup lang="ts">
import type { DemoBillingDocument } from '~/utils/demoBillingDocument'
import { money } from '~/utils/demoBilling'
withDefaults(defineProps<{ document: DemoBillingDocument; allowPrint?: boolean }>(), {
  allowPrint: true,
})
const emit = defineEmits<{ close: [] }>()
// เรียกจากปุ่มใน browser เท่านั้น เปิดกล่องพิมพ์ให้ผู้ใช้เลือกเครื่องพิมพ์หรือ Save as PDF
function printDocument() { window.print() }
</script>

<template>
  <section class="billing-document" aria-label="ตัวอย่างเอกสารบิล">
    <div class="document-actions">
      <button v-if="allowPrint" type="button" class="primary-btn" @click="printDocument">พิมพ์ / บันทึก PDF</button>
      <button type="button" class="secondary-btn" @click="emit('close')">ปิดตัวอย่างเอกสาร</button>
    </div>
    <header>
      <p>ระบบบริหารจัดการหอพัก</p>
      <h2>{{ document.kind === 'RECEIPT' ? 'ใบเสร็จรับเงิน' : 'ใบแจ้งหนี้' }} (ตัวอย่าง)</h2>
      <p>เลขที่ {{ document.kind === 'RECEIPT' ? 'RC' : 'INV' }}-{{ document.invoice.id }} · รอบ {{ document.invoice.period }}</p>
    </header>
    <p>ห้อง {{ document.invoice.roomNumber }} · ผู้เช่า {{ document.invoice.tenantName }}</p>
    <p>สัญญา #{{ document.invoice.rentalId }} · ครบกำหนด {{ document.invoice.dueDate }}</p>
    <p>ยอด ณ วันที่ {{ document.asOf }} ตามเวลาไทย</p>
    <table>
      <thead><tr><th scope="col">รายการ</th><th scope="col">จำนวนเงิน</th></tr></thead>
      <tbody>
        <tr v-if="document.invoice.rentCents > 0"><th scope="row">ค่าเช่าห้อง</th><td>{{ money(document.invoice.rentCents) }}</td></tr>
        <tr v-if="document.invoice.securityDueCents > 0"><th scope="row">เงินประกันที่ยังขาด</th><td>{{ money(document.invoice.securityDueCents) }}</td></tr>
        <tr><th scope="row">น้ำ {{ (document.invoice.water.after - document.invoice.water.before) / 100 }} หน่วย × {{ money(document.invoice.water.rateCents) }}</th><td>{{ money(document.invoice.water.amountCents) }}</td></tr>
        <tr><th scope="row">ไฟ {{ (document.invoice.electricity.after - document.invoice.electricity.before) / 100 }} หน่วย × {{ money(document.invoice.electricity.rateCents) }}</th><td>{{ money(document.invoice.electricity.amountCents) }}</td></tr>
        <tr v-if="document.invoice.damageCents > 0"><th scope="row">ค่าเสียหาย</th><td>{{ money(document.invoice.damageCents) }}</td></tr>
        <tr v-if="document.invoice.otherCents > 0"><th scope="row">ค่าใช้จ่ายอื่น</th><td>{{ money(document.invoice.otherCents) }}</td></tr>
        <tr v-if="document.invoice.checkoutSettlement?.depositAppliedCents"><th scope="row">หักเงินประกัน</th><td>-{{ money(document.invoice.checkoutSettlement.depositAppliedCents) }}</td></tr>
        <tr><th scope="row">ค่าปรับ</th><td>{{ money(document.lateCents) }}</td></tr>
      </tbody>
      <tfoot><tr><th scope="row">{{ document.kind === 'RECEIPT' ? 'รับชำระรวม' : 'รวมยอดตามเอกสาร' }}</th><td>{{ money(document.totalCents) }}</td></tr></tfoot>
    </table>
    <template v-if="document.invoice.payment">
      <p>รับชำระแล้ว · {{ document.invoice.payment.method === 'CASH' ? 'เงินสด' : 'เงินโอน' }}</p>
      <p>เวลารับชำระ {{ new Date(document.invoice.payment.paidAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' }) }}</p>
      <p v-if="document.invoice.payment.reference">อ้างอิง {{ document.invoice.payment.reference }}</p>
    </template>
  </section>
</template>

<style scoped>
/* จุดแก้กระดาษอยู่ที่ @page ส่วนขนาดตัวหนังสือ/ระยะขอบเอกสารอยู่ใน .billing-document */
.billing-document { max-width: 34rem; margin: 1rem auto; padding: 1.25rem; border: 1px solid var(--border); border-radius: .85rem; color: var(--ink); background: var(--surface); overflow-wrap: anywhere; }
.document-actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: .75rem; }
.primary-btn,
.secondary-btn { min-height: 2.5rem; padding: .45rem .95rem; border-radius: .55rem; cursor: pointer; font: inherit; font-size: .88rem; font-weight: 600; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
header { border-bottom: 2px solid #334155; margin-bottom: 1rem; }
h2 { line-height: 1.6; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: .65rem .25rem; border-bottom: 1px solid #cbd5e1; text-align: left; }
td { text-align: right; white-space: nowrap; }
tfoot { font-weight: bold; }
footer { margin-top: 1.5rem; font-size: .8rem; color: var(--muted); }
@media print {
  .document-actions { display: none; }
  .billing-document { margin: 0; padding: 16mm 18mm; border: 0; border-radius: 0; max-width: none; font-size: 11pt; color: #111; background: #fff; }
  tr { break-inside: avoid; }
}
</style>

<style>
@page {
  size: A4 portrait;
  margin: 0;
}
</style>
