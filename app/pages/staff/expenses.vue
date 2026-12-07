<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useDemoExpenses } from '~/composables/useDemoExpenses'
import { useDemoAuth } from '~/composables/useDemoAuth'
import { money, thaiToday } from '~/utils/demoBilling'
import { readDemoSlip } from '~/utils/demoSlip'
import { demoExpenseActor, type DemoExpense, type ExpenseDecision } from '~/utils/demoExpenses'

// ข้อมูลและกฎบันทึกอยู่ใน composable หน้านี้ดูแลการเลือกไฟล์/เหตุการณ์และการแสดงผล
const { today, form, editingId, search, categoryFilter, statusFilter, visibleExpenses, visibleTotal, errorMessage, successMessage,
 expenseCategories, expenseStatusLabels, resetForm, editExpense, saveExpense, reviewExpense } = useDemoExpenses()
const { currentUser } = useDemoAuth()
const readingImage = ref(false)
const evidenceError = ref('')
const fileKey = ref(0)
let selectionVersion = 0
onMounted(() => { today.value = thaiToday() })
onUnmounted(() => { selectionVersion++ })

function clearImageSelection() {
  selectionVersion++; readingImage.value = false; evidenceError.value = ''; fileKey.value++
}
function resetExpenseForm() { clearImageSelection(); resetForm() }
function startEdit(expense: DemoExpense) { clearImageSelection(); editExpense(expense) }
function removeEvidence() { clearImageSelection(); form.value.evidence = null }
async function selectEvidence(event: Event) {
  const version = ++selectionVersion
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  evidenceError.value = ''; readingImage.value = Boolean(file)
  if (!file) return
  try {
    // ใช้ตัวอ่าน PNG/JPEG/WebP เดียวกับสลิป เพื่อตรวจขนาด/ชนิดและเปิดรูปจริงก่อนบันทึก
    const evidence = await readDemoSlip(file)
    if (version === selectionVersion) form.value.evidence = evidence
  } catch (error) {
    if (version === selectionVersion) { evidenceError.value = (error as Error).message.replaceAll('สลิป', 'หลักฐานรายจ่าย'); input.value = '' }
  } finally { if (version === selectionVersion) readingImage.value = false }
}
function submitExpense() {
  // รอรูปเสร็จก่อน และไม่ปล่อยให้ไฟล์ผิดถูกมองข้าม; ถ้าไม่ต้องการรูปให้กดนำรูปออก
  if (readingImage.value || evidenceError.value) return
  saveExpense()
  if (successMessage.value) clearImageSelection()
}
const reviewingExpense = ref<DemoExpense | null>(null)
const reviewDecision = ref<ExpenseDecision>('APPROVED')
const reviewReason = ref('')

function startReview(expense: DemoExpense) {
  reviewingExpense.value = { ...expense }
  reviewDecision.value = 'APPROVED'
  reviewReason.value = ''
  errorMessage.value = ''
  successMessage.value = ''
}

function cancelReview() {
  reviewingExpense.value = null
  reviewReason.value = ''
  errorMessage.value = ''
}

function submitReview() {
  if (currentUser.value?.role !== 'OWNER') {
    errorMessage.value = 'เฉพาะเจ้าของหอเท่านั้นที่อนุมัติรายจ่ายได้'
    return
  }
  const selected = reviewingExpense.value
  if (!selected) return
  if (reviewExpense(selected.id, reviewDecision.value, reviewReason.value, selected.revision)) {
    reviewingExpense.value = null
    reviewReason.value = ''
  }
}
</script>

<template>
  <main class="expenses-page">
    <NuxtLink to="/">กลับหน้าแรก</NuxtLink>
    <h1>รายจ่ายหอพัก</h1>
    <p>ต้นแบบข้อมูลตัวอย่าง รายการและรูปจะเริ่มใหม่เมื่อรีเฟรช ผู้บันทึก: {{ demoExpenseActor }}</p>
    <p>รายการใหม่ส่งเป็นรออนุมัติ ยังไม่ใช่ยอดที่เจ้าของอนุมัติ และยังไม่มีระบบบัญชี/สิทธิ์จริง</p>
    <section aria-labelledby="expense-form-title" class="panel">
      <h2 id="expense-form-title">{{ editingId === null ? 'เพิ่มรายจ่าย' : `แก้ไขรายจ่าย #${editingId}` }}</h2>
      <!-- saveExpense ตรวจซ้ำก่อนเปลี่ยนข้อมูล ไม่อาศัยแค่ required/min ของ browser -->
      <form @submit.prevent="submitExpense">
        <div class="fields">
          <label>หมวดรายจ่าย<select v-model="form.category" required>
            <option value="" disabled>เลือกหมวด</option>
            <option v-for="category in expenseCategories" :key="category" :value="category">{{ category }}</option>
          </select></label>
          <label>วันที่รายจ่าย<input v-model="form.expenseDate" type="date" :max="today" required></label>
          <label>จำนวนเงิน (บาท)<input v-model="form.amount" type="number" min="0.01" max="10000000" step="0.01" required></label>
        </div>
        <label>รายละเอียดรายจ่าย<textarea v-model="form.description" maxlength="500" rows="3" required /></label>
        <label>เลขอ้างอิงหลักฐาน (ถ้ามี)<input v-model="form.evidenceRef" maxlength="200"></label>
        <label>รูปหลักฐาน (ถ้ามี)<input :key="fileKey" type="file" accept="image/png,image/jpeg,image/webp" @change="selectEvidence"></label>
        <p>รับ PNG/JPEG/WebP ไม่เกิน 2 MiB รูปเก็บในหน่วยความจำ ไม่ส่งไป server</p>
        <p v-if="readingImage" role="status">กำลังอ่านรูปหลักฐาน…</p>
        <p v-if="evidenceError" role="alert">{{ evidenceError }}</p>
        <figure v-if="form.evidence">
          <img :src="form.evidence.dataUrl" alt="รูปหลักฐานรายจ่ายก่อนบันทึก">
          <figcaption>{{ form.evidence.name }}</figcaption>
        </figure>
        <button v-if="form.evidence || evidenceError || readingImage" type="button" @click="removeEvidence">นำรูปออกจากฟอร์ม</button>
        <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status">{{ successMessage }}</p>
        <button type="submit" :disabled="readingImage || Boolean(evidenceError)">{{ editingId === null ? 'บันทึกรายจ่ายรออนุมัติ' : 'บันทึกการแก้ไขรายจ่าย' }}</button>
        <button type="button" @click="resetExpenseForm">{{ editingId === null ? 'ล้างฟอร์ม' : 'ยกเลิกแก้ไข' }}</button>
      </form>
    </section>
    <section aria-labelledby="expense-list-title">
      <h2 id="expense-list-title">รายการรายจ่าย</h2>
      <div class="fields">
        <label>ค้นหารหัส รายละเอียด หรืออ้างอิง<input v-model="search" type="search"></label>
        <label>กรองหมวด<select v-model="categoryFilter"><option value="">ทุกหมวด</option>
          <option v-for="category in expenseCategories" :key="category" :value="category">{{ category }}</option>
        </select></label>
        <label>กรองสถานะ<select v-model="statusFilter"><option value="">ทุกสถานะ</option>
          <option v-for="(label, status) in expenseStatusLabels" :key="status" :value="status">{{ label }}</option>
        </select></label>
      </div>
      <!-- ยอดนี้รวมทุกสถานะที่ผ่านตัวกรอง จึงต้องระบุความหมาย ไม่เรียกว่ายอดอนุมัติ -->
      <p>แสดง {{ visibleExpenses.length }} รายการ · รวมรายการที่แสดง {{ money(visibleTotal) }} (ไม่ใช่ยอดอนุมัติ)</p>
      <p v-if="!visibleExpenses.length" class="empty">ยังไม่มีรายจ่ายที่ตรงตัวกรอง เพิ่มรายการด้านบนหรือล้างตัวกรอง</p>
      <form v-if="reviewingExpense" class="panel" @submit.prevent="submitReview">
        <h3>พิจารณา {{ reviewingExpense.code }} (รุ่น {{ reviewingExpense.revision }})</h3>
        <p>{{ reviewingExpense.description }} · {{ money(reviewingExpense.amountCents) }}</p>
        <label>ผลการพิจารณา
          <select v-model="reviewDecision">
            <option value="APPROVED">อนุมัติ</option>
            <option value="REJECTED">ไม่อนุมัติ</option>
          </select>
        </label>
        <label>เหตุผล (จำเป็นเมื่อไม่อนุมัติ)
          <textarea v-model="reviewReason" :required="reviewDecision === 'REJECTED'" maxlength="500" rows="2" />
        </label>
        <button type="submit">ยืนยันผลการพิจารณา</button>
        <button type="button" @click="cancelReview">ยกเลิก</button>
      </form>
      <div class="expense-list">
        <article v-for="expense in visibleExpenses" :key="expense.id" :aria-label="`รายจ่าย ${expense.code}`" class="panel">
          <h3>{{ expense.code }} · {{ expense.category }}</h3>
          <p>{{ expense.description }}</p>
          <p><strong>{{ money(expense.amountCents) }}</strong> · วันที่ {{ expense.expenseDate }}</p>
          <p>สถานะ: {{ expenseStatusLabels[expense.status] }} · ผู้บันทึก {{ expense.createdBy }}</p>
          <button v-if="expense.status === 'SUBMITTED' && currentUser?.role === 'OWNER'" type="button" @click="startReview(expense)">อนุมัติ / ไม่อนุมัติ {{ expense.code }}</button>
          <p v-if="expense.evidenceRef">อ้างอิง: {{ expense.evidenceRef }}</p>
          <details v-if="expense.evidence">
            <summary>ดูหลักฐาน {{ expense.code }}</summary>
            <img :src="expense.evidence.dataUrl" :alt="`หลักฐานรายจ่าย ${expense.code}`">
          </details>
          <button v-if="expense.status === 'SUBMITTED'" type="button" @click="startEdit(expense)">แก้ไข {{ expense.code }}</button>
          <p v-if="expense.review">พิจารณา: {{ expense.review.decision === 'APPROVED' ? 'อนุมัติ' : 'ไม่อนุมัติ' }} โดย {{ expense.review.reviewedBy }} · {{ expense.review.reason || 'ไม่มีหมายเหตุ' }}</p>
          <details>
            <summary>ประวัติ {{ expense.code }} ({{ expense.history.length }} ครั้ง)</summary>
            <ul>
              <li v-for="entry in expense.history" :key="entry.revision">
                รุ่น {{ entry.revision }} · {{ entry.changedAt }} · {{ entry.actor }}
                <p v-if="entry.before">เดิม: {{ entry.before.description }} · {{ money(entry.before.amountCents) }} · {{ entry.before.expenseDate }}</p>
                <p>บันทึก: {{ entry.after.description }} · {{ money(entry.after.amountCents) }} · {{ entry.after.expenseDate }} · {{ entry.after.category }}</p>
                <p>หลักฐาน: {{ entry.after.evidenceRef || 'ไม่มีอ้างอิง' }} · {{ entry.after.evidenceName || 'ไม่มีรูป' }}</p>
              </li>
            </ul>
          </details>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* จุดแก้ความกว้าง/ช่องไฟ: max-width, padding และ gap; ใช้การ์ดเพื่ออ่านได้ทั้งหน้าจอแคบ/กว้าง */
.expenses-page { max-width: 64rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }
.panel { border: 1px solid #cbd5e1; border-radius: .75rem; padding: 1rem; margin-block: 1rem; }
.fields, .expense-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1rem; }
label { display: grid; min-width: 0; gap: .4rem; margin-block: .5rem; }
input, select, textarea { width: 100%; box-sizing: border-box; min-width: 0; }
input, select, textarea, button { padding: .6rem; font: inherit; border: 1px solid #64748b; border-radius: .35rem; }
button, summary { cursor: pointer; }
button { margin: .25rem; transition: background-color 150ms; }
button:active { transform: scale(.98); }
button:focus-visible, summary:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
button:disabled { opacity: .55; cursor: not-allowed; }
article { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
article p { white-space: pre-wrap; }
figure { margin: 1rem 0; }
img { max-width: 100%; max-height: 24rem; object-fit: contain; }
.empty { padding: 1rem; border: 1px dashed #94a3b8; }
[role="alert"] { color: #b91c1c; }
</style>
