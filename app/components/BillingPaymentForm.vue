<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import type { DemoInvoice } from '~/composables/useDemoBilling'
import { readDemoSlip, type DemoSlip } from '~/utils/demoSlip'
import { money } from '~/utils/demoBilling'

// หน้าบิลส่งข้อมูลและฟังก์ชันบันทึกมาให้ component นี้ ไม่เรียก API หรือแก้ props โดยตรง
const props = defineProps<{
  invoice: DemoInvoice
  totalCents: number
  submitProof: (id: number, reference: string, image: DemoSlip) => void
  receivePayment: (id: number, amount: unknown, method: 'CASH' | 'TRANSFER') => void
}>()
const emit = defineEmits<{ close: []; paid: []; refresh: [] }>()
const payment = ref({ method: props.invoice.proof ? 'TRANSFER' as const : 'CASH' as 'CASH' | 'TRANSFER', amount: String(props.totalCents / 100), reference: '' })
const slip = ref<DemoSlip | null>(null)
const reading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
let selectionVersion = 0
onUnmounted(() => { selectionVersion++ })

async function selectSlip(event: Event) {
  // ถ้าเลือกไฟล์ใหม่ก่อนอ่านไฟล์เก่าเสร็จ จะยอมรับเฉพาะผลจากครั้งล่าสุด
  const version = ++selectionVersion
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  slip.value = null; errorMessage.value = ''; successMessage.value = ''
  reading.value = Boolean(file)
  if (!file) return
  try {
    const image = await readDemoSlip(file)
    if (version === selectionVersion) slip.value = image
  } catch (error) {
    if (version === selectionVersion) { errorMessage.value = (error as Error).message; input.value = '' }
  } finally { if (version === selectionVersion) reading.value = false }
}

function saveProof() {
  errorMessage.value = ''; successMessage.value = ''
  try {
    if (reading.value || !slip.value) throw new Error('เลือกรูปสลิปและรอให้อ่านรูปเสร็จก่อนส่ง')
    props.submitProof(props.invoice.id, payment.value.reference, slip.value)
    slip.value = null
    successMessage.value = 'ส่งรูปสลิปแล้ว รอตรวจเงินเข้า ยังไม่ถือว่ารับชำระ'
  } catch (error) { errorMessage.value = (error as Error).message }
}

function confirmPayment() {
  errorMessage.value = ''; successMessage.value = ''
  try {
    props.receivePayment(props.invoice.id, payment.value.amount, payment.value.method)
    emit('paid')
  } catch (error) { emit('refresh'); errorMessage.value = (error as Error).message }
}
</script>

<template>
  <form class="panel" @submit.prevent="confirmPayment">
    <h2>รับชำระบิล #{{ invoice.id }}</h2>
    <p class="hint">ยอดเต็มล่าสุด {{ money(totalCents) }} ไม่รับชำระบางส่วน</p>
    <div class="fields">
      <label>วิธีชำระ<select v-model="payment.method"><option value="CASH">เงินสด</option><option value="TRANSFER">โอนและตรวจหลักฐาน</option></select></label>
      <label>ยอดรับชำระ (บาท)<input v-model="payment.amount" type="number" min="0.01" step="0.01" required></label>
    </div>
    <template v-if="payment.method === 'TRANSFER'">
      <p class="hint">แนบรูปสลิปตัวอย่าง PNG/JPEG/WebP ไม่เกิน 2 MiB รูปยังไม่ถูกส่งไป server และจะหายเมื่อรีเฟรช</p>
      <template v-if="!invoice.proof">
        <label>เลขอ้างอิงหลักฐาน<input v-model="payment.reference" minlength="3" maxlength="200"></label>
        <!-- accept เป็นตัวช่วยเลือกไฟล์ ส่วนการตรวจจริงอยู่ใน readDemoSlip และ submitProof -->
        <label>รูปสลิป<input type="file" accept="image/png,image/jpeg,image/webp" @change="selectSlip"></label>
        <p v-if="reading" role="status">กำลังอ่านรูปสลิป…</p>
        <figure v-if="slip"><img :src="slip.dataUrl" alt="รูปสลิปที่เลือกก่อนส่ง"><figcaption>{{ slip.name }}</figcaption></figure>
        <button type="button" class="row-btn" :disabled="reading || !slip" @click="saveProof">ส่งรูปสลิปเพื่อรอตรวจ</button>
      </template>
      <figure v-else>
        <img v-if="invoice.proof.image" :src="invoice.proof.image.dataUrl" alt="สลิปที่รอตรวจเงินเข้า">
        <figcaption>หลักฐานรอตรวจ: {{ invoice.proof.reference }} ตรวจเงินเข้าก่อนยืนยัน</figcaption>
      </figure>
    </template>
        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
    <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>
    <div class="actions">
      <button type="submit" class="primary-btn" :disabled="reading || (payment.method === 'TRANSFER' && !invoice.proof)">{{ payment.method === 'TRANSFER' ? 'ยืนยันตรวจเงินเข้าและรับเต็มยอดตัวอย่าง' : 'ยืนยันรับเงินสดเต็มยอดตัวอย่าง' }}</button>
      <!-- ปิดฟอร์มอย่างเดียว ไม่ลบหลักฐานที่ส่งแล้ว; key ของ component ทำให้เปิดบิลใหม่ได้ฟอร์มใหม่ -->
      <button type="button" class="secondary-btn" @click="emit('close')">ยกเลิก</button>
    </div>
  </form>
</template>

<style scoped>
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: .85rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.hint { margin: 0; font-size: .86rem; color: var(--muted); }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: .85rem; }
label { min-width: 0; display: grid; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
input, select { width: 100%; min-width: 0; box-sizing: border-box; min-height: 2.75rem; padding: .55rem .75rem; font: inherit; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
.actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: .25rem; }
.primary-btn,
.secondary-btn,
.row-btn { display: inline-flex; align-items: center; min-height: 2.5rem; padding: .45rem 1rem; border-radius: .6rem; font: inherit; font-size: .86rem; font-weight: 600; cursor: pointer; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover:not(:disabled) { background: var(--cta-hover); }
.secondary-btn,
.row-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover:not(:disabled),
.row-btn:hover:not(:disabled) { background: var(--bg); border-color: var(--ink); }
button:disabled { opacity: .45; cursor: not-allowed; }
button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
figure { margin: 0; overflow-wrap: anywhere; }
img { display: block; max-width: 100%; max-height: 24rem; object-fit: contain; }
</style>
