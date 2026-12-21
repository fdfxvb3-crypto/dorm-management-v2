<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useDemoExpenses } from '~/composables/useDemoExpenses'
import { useDemoAuth } from '~/composables/useDemoAuth'
import { money, thaiToday } from '~/utils/demoBilling'
import { readDemoSlip } from '~/utils/demoSlip'
import { demoExpenseActor, type DemoExpense, type ExpenseDecision } from '~/utils/demoExpenses'

// ข้อมูลและกฎบันทึกอยู่ใน composable หน้านี้ดูแลการเลือกไฟล์/เหตุการณ์และการแสดงผล
const { expenses, today, form, editingId, search, categoryFilter, statusFilter, visibleExpenses, visibleTotal, errorMessage, successMessage,
 expenseCategories, expenseStatusLabels, resetForm, editExpense, saveExpense, reviewExpense } = useDemoExpenses()
const pendingCount = computed(() => expenses.value.filter(item => item.status === 'SUBMITTED').length)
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
        <header class="page-header">
      <div>
        <h1>รายจ่ายหอพัก</h1>
        <p class="subtitle">
        </p>
      </div>
      <div class="header-pills">
        <p class="count-pill">ทั้งหมด {{ expenses.length }} รายการ</p>
        <p v-if="pendingCount" class="count-pill warn">
          รออนุมัติ {{ pendingCount }} รายการ
        </p>
      </div>
    </header>
    <section aria-labelledby="expense-form-title" class="panel">
      <h2 id="expense-form-title">{{ editingId === null ? 'เพิ่มรายจ่าย' : `แก้ไขรายจ่าย #${editingId}` }}</h2>
      <!-- saveExpense ตรวจซ้ำก่อนเปลี่ยนข้อมูล ไม่อาศัยแค่ required/min ของ browser -->
      <form class="form-stack" @submit.prevent="submitExpense">
        <div class="fields">
          <label class="field">
            <span>หมวดรายจ่าย</span>
            <select v-model="form.category" required>
              <option value="" disabled>เลือกหมวด</option>
              <option v-for="category in expenseCategories" :key="category" :value="category">{{ category }}</option>
            </select>
          </label>
          <label class="field">
            <span>วันที่รายจ่าย</span>
            <input v-model="form.expenseDate" type="date" :max="today" required>
          </label>
          <label class="field">
            <span>จำนวนเงิน (บาท)</span>
            <input v-model="form.amount" type="number" min="0.01" max="10000000" step="0.01" required>
          </label>
        </div>
        <label class="field">
          <span>รายละเอียดรายจ่าย</span>
          <textarea v-model="form.description" maxlength="500" rows="3" placeholder="ระบุรายละเอียดค่าใช้จ่าย" required />
        </label>
            <section class="sub-section" aria-labelledby="expense-evidence-title">
          <h3 id="expense-evidence-title">หลักฐานรายจ่าย</h3>
          <div class="fields">
            <label class="field">
              <span>เลขอ้างอิงหลักฐาน (ถ้ามี)</span>
              <input v-model="form.evidenceRef" maxlength="200" placeholder="เช่น เลขใบเสร็จ หรือรหัสอ้างอิง">
            </label>
            <label class="field">
              <span>รูปหลักฐาน (ถ้ามี)</span>
              <input :key="fileKey" type="file" accept="image/png,image/jpeg,image/webp" @change="selectEvidence">
            </label>
          </div>
          <p class="hint">รับ PNG/JPEG/WebP ไม่เกิน 2 MiB (เก็บในหน่วยความจำชั่วคราว)</p>
          <p v-if="readingImage" role="status" class="hint">กำลังอ่านรูปหลักฐาน…</p>
          <p v-if="evidenceError" role="alert" class="alert-box error">{{ evidenceError }}</p>
          <figure v-if="form.evidence" class="evidence-preview">
            <img :src="form.evidence.dataUrl" alt="รูปหลักฐานรายจ่ายก่อนบันทึก">
            <figcaption class="hint">{{ form.evidence.name }}</figcaption>
          </figure>
          <div v-if="form.evidence || evidenceError || readingImage" class="actions">
            <button type="button" class="secondary-btn" @click="removeEvidence">นำรูปออกจากฟอร์ม</button>
          </div>
        </section>

        <p v-if="errorMessage" role="alert" class="alert-box error">{{ errorMessage }}</p>
        <p v-if="successMessage" role="status" class="alert-box ok">{{ successMessage }}</p>
        <div class="actions">
          <button type="submit" class="primary-btn" :disabled="readingImage || Boolean(evidenceError)">
            {{ editingId === null ? 'บันทึกรายจ่ายรออนุมัติ' : 'บันทึกการแก้ไขรายจ่าย' }}
          </button>
          <button type="button" class="secondary-btn" @click="resetExpenseForm">
            {{ editingId === null ? 'ล้างฟอร์ม' : 'ยกเลิกแก้ไข' }}
          </button>
        </div>
      </form>
    </section>
        <section aria-labelledby="expense-list-title" class="panel">
      <div class="card-head">
        <h2 id="expense-list-title">รายการรายจ่าย</h2>
        <!-- ยอดนี้รวมทุกสถานะที่ผ่านตัวกรอง จึงต้องระบุความหมาย ไม่เรียกว่ายอดอนุมัติ -->
        <span class="count-pill">
          แสดง {{ visibleExpenses.length }} รายการ · รวม {{ money(visibleTotal) }} (ไม่ใช่ยอดอนุมัติ)
        </span>
      </div>
      <div class="fields">
        <label class="field">
          <span>ค้นหารหัส รายละเอียด หรืออ้างอิง</span>
          <input v-model="search" type="search" placeholder="พิมพ์รหัส, รายละเอียด หรืออ้างอิง">
        </label>
        <label class="field">
          <span>กรองหมวด</span>
          <select v-model="categoryFilter">
            <option value="">ทุกหมวด</option>
            <option v-for="category in expenseCategories" :key="category" :value="category">{{ category }}</option>
          </select>
        </label>
        <label class="field">
          <span>กรองสถานะ</span>
          <select v-model="statusFilter">
            <option value="">ทุกสถานะ</option>
            <option v-for="(label, status) in expenseStatusLabels" :key="status" :value="status">{{ label }}</option>
          </select>
        </label>
      </div>
      <p v-if="!visibleExpenses.length" class="empty">ยังไม่มีรายจ่ายที่ตรงตัวกรอง เพิ่มรายการด้านบนหรือล้างตัวกรอง</p>
      <form v-if="reviewingExpense" class="sub-card" @submit.prevent="submitReview">
        <div class="card-head">
          <h3>พิจารณา {{ reviewingExpense.code }} (รุ่น {{ reviewingExpense.revision }})</h3>
          <span class="status-pill" data-tone="warn">รออนุมัติ</span>
        </div>
        <p class="detail-line">{{ reviewingExpense.description }} · <strong>{{ money(reviewingExpense.amountCents) }}</strong></p>
        <div class="fields">
          <label class="field">
            <span>ผลการพิจารณา</span>
            <select v-model="reviewDecision">
              <option value="APPROVED">อนุมัติ</option>
              <option value="REJECTED">ไม่อนุมัติ</option>
            </select>
          </label>
          <label class="field">
            <span>เหตุผล (จำเป็นเมื่อไม่อนุมัติ)</span>
            <textarea v-model="reviewReason" :required="reviewDecision === 'REJECTED'" maxlength="500" rows="2" placeholder="ระบุหมายเหตุหรือเหตุผลที่ไม่อนุมัติ" />
          </label>
        </div>
        <div class="actions">
          <button type="submit" class="primary-btn">ยืนยันผลการพิจารณา</button>
          <button type="button" class="secondary-btn" @click="cancelReview">ยกเลิก</button>
        </div>
      </form>
      <div class="expense-list">
               <article v-for="expense in visibleExpenses" :key="expense.id" :aria-label="`รายจ่าย ${expense.code}`" class="sub-card expense-card">
          <div class="card-head">
            <h3>{{ expense.code }} · {{ expense.category }}</h3>
            <span
              class="status-pill"
              :data-tone="expense.status === 'APPROVED' ? 'ok' : expense.status === 'REJECTED' ? 'danger' : 'warn'"
            >
              {{ expenseStatusLabels[expense.status] }}
            </span>
          </div>
          <p class="detail-line"><strong class="amount">{{ money(expense.amountCents) }}</strong> · วันที่ {{ expense.expenseDate }}</p>
          <p class="detail-line">{{ expense.description }}</p>
          <p class="hint">
            ผู้บันทึก {{ expense.createdBy }}
            <template v-if="expense.evidenceRef"> · อ้างอิง {{ expense.evidenceRef }}</template>
          </p>
          <p v-if="expense.review" class="hint">
            พิจารณา: {{ expense.review.decision === 'APPROVED' ? 'อนุมัติ' : 'ไม่อนุมัติ' }} โดย {{ expense.review.reviewedBy }} · {{ expense.review.reason || 'ไม่มีหมายเหตุ' }}
          </p>
          <div v-if="expense.status === 'SUBMITTED'" class="actions">
            <button v-if="currentUser?.role === 'OWNER'" type="button" class="primary-btn" @click="startReview(expense)">
              อนุมัติ / ไม่อนุมัติ
            </button>
            <button type="button" class="secondary-btn" @click="startEdit(expense)">แก้ไข</button>
          </div>
          <details v-if="expense.evidence" class="disclosure">
            <summary>ดูหลักฐาน {{ expense.code }}</summary>
            <img :src="expense.evidence.dataUrl" :alt="`หลักฐานรายจ่าย ${expense.code}`">
          </details>
          <details class="disclosure">
            <summary>ประวัติ {{ expense.code }} ({{ expense.history.length }} ครั้ง)</summary>
            <ul class="history-list">
              <li v-for="entry in expense.history" :key="entry.revision">
                <strong>รุ่น {{ entry.revision }}</strong> · {{ entry.changedAt }} · {{ entry.actor }}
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
/* โครงสร้างหลักและส่วนหัว (ตรงกับหน้าคืนห้อง) */
.expenses-page { max-width: 72rem; display: grid; gap: 1.25rem; color: var(--ink); }
.page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; }
.page-header h1 { margin: 0; font-size: 1.55rem; font-weight: 600; letter-spacing: -.02em; line-height: 1.25; }
.subtitle { margin: .2rem 0 0; font-size: .88rem; color: var(--muted); }
.header-pills { display: flex; flex-wrap: wrap; gap: .5rem; }
.count-pill { margin: 0; padding: .35rem .8rem; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); font-size: .84rem; font-weight: 600; color: var(--muted); font-variant-numeric: tabular-nums; }
.count-pill.warn { background: var(--warn-bg); border-color: transparent; color: var(--warn-ink); }

/* กล่องเนื้อหา ฟอร์ม และช่องกรอก */
.panel { background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 1.25rem; display: grid; gap: 1rem; }
.panel h2 { margin: 0; font-size: 1rem; font-weight: 600; }
.form-stack { display: grid; gap: 1rem; }
.sub-section { display: grid; gap: .6rem; padding-top: .85rem; border-top: 1px solid var(--divider); }
.sub-section h3 { margin: 0; font-size: .92rem; font-weight: 600; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: .85rem; }
.field { display: grid; min-width: 0; gap: .35rem; font-size: .86rem; font-weight: 500; color: var(--ink); }
.field input,
.field select,
.field textarea { min-width: 0; width: 100%; min-height: 2.75rem; padding: .55rem .75rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--surface); color: var(--ink); font: inherit; }

/* ปุ่มกดและกล่องแจ้งเตือน */
.actions { display: flex; flex-wrap: wrap; gap: .6rem; }
.primary-btn,
.secondary-btn { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; min-height: 2.75rem; padding: .5rem 1.05rem; border-radius: .6rem; font: inherit; font-size: .88rem; font-weight: 600; cursor: pointer; transition: background-color .15s ease; }
.primary-btn { border: 0; background: var(--cta); color: #ffffff; }
.primary-btn:hover { background: var(--cta-hover); }
.secondary-btn { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary-btn:hover { background: var(--bg); }
.primary-btn:disabled,
.secondary-btn:disabled { opacity: .55; cursor: not-allowed; }
.alert-box { margin: 0; padding: .7rem .9rem; border-radius: .6rem; font-size: .86rem; font-weight: 500; }
.alert-box.ok { background: var(--ok-bg); color: var(--ok-ink); }
.alert-box.error { background: var(--danger-bg); color: var(--danger-ink); }

/* การ์ดรายจ่าย ป้ายสถานะ และส่วนพับเก็บหลักฐาน/ประวัติ */
.expense-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: .85rem; }
.sub-card { display: grid; gap: .55rem; align-content: start; padding: 1rem; border: 1px solid var(--border); border-radius: .85rem; background: var(--bg); }
.sub-card h3 { margin: 0; font-size: .95rem; font-weight: 600; }
.card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.expense-card { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.expense-card p { white-space: pre-wrap; }
.detail-line { margin: 0; font-size: .88rem; font-variant-numeric: tabular-nums; }
.amount { font-size: 1rem; }
.hint { margin: 0; font-size: .84rem; color: var(--muted); }
.empty { margin: 0; padding: 1.25rem; border: 1px dashed var(--border); border-radius: .85rem; background: var(--bg); color: var(--muted); font-size: .88rem; text-align: center; }
.status-pill { display: inline-block; padding: .16rem .6rem; border-radius: 999px; font-size: .75rem; font-weight: 600; }
.status-pill[data-tone='ok'] { background: var(--ok-bg); color: var(--ok-ink); }
.status-pill[data-tone='warn'] { background: var(--warn-bg); color: var(--warn-ink); }
.status-pill[data-tone='danger'] { background: var(--danger-bg); color: var(--danger-ink); }
.evidence-preview { margin: 0; display: grid; gap: .4rem; }
.evidence-preview img,
.disclosure img { max-width: 100%; max-height: 20rem; border: 1px solid var(--border); border-radius: .6rem; object-fit: contain; background: var(--surface); }
.disclosure { border: 1px solid var(--border); border-radius: .6rem; background: var(--surface); padding: .55rem .75rem; font-size: .84rem; }
.disclosure summary { cursor: pointer; font-weight: 500; color: var(--ink); }
.disclosure summary:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.disclosure[open] summary { margin-bottom: .5rem; }
.history-list { margin: 0; padding-left: 1.15rem; display: grid; gap: .5rem; color: var(--muted); }
.history-list p { margin: .15rem 0 0; }
</style>

