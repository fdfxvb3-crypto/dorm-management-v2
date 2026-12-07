import { computed, ref } from 'vue'
import { useState } from '#app'
import { thaiToday } from '~/utils/demoBilling'
import {
  createDemoExpense,
  reviseDemoExpense,
  reviewDemoExpense,
  expenseCategories,
  expenseStatusLabels,
  type DemoExpense,
  type ExpenseForm,
  type ExpenseStatus,
  type ExpenseDecision,
} from '~/utils/demoExpenses'
export function useDemoExpenses() {
  // รายการใช้ key ร่วมสำหรับหน้ารายจ่าย/อนุมัติ/รายงานในอนาคต ยังไม่ใช่การบันทึกถาวร
  const expenses = useState<DemoExpense[]>('demo-expenses', () => [])
  const today = useState('demo-expense-today', () => thaiToday())
  function emptyForm(): ExpenseForm {
    return { category: '', description: '', amount: '', expenseDate: today.value, evidenceRef: '', evidence: null }
  }
  const form = ref(emptyForm())
  const editingId = ref<number | null>(null)
  const editingRevision = ref<number | null>(null)
  const search = ref('')
  const categoryFilter = ref('')
  const statusFilter = ref<ExpenseStatus | ''>('')
  const errorMessage = ref('')
  const successMessage = ref('')
  const visibleExpenses = computed(() => {
    const query = search.value.trim().toLowerCase()
    return expenses.value.filter(item => `${item.code} ${item.description} ${item.evidenceRef}`.toLowerCase().includes(query)
      && (!categoryFilter.value || item.category === categoryFilter.value) && (!statusFilter.value || item.status === statusFilter.value))
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.id - a.id)
  })
  // ยอดรายการที่เห็น ไม่ใช่ยอดอนุมัติจริง ต้องแสดงชื่อยอดให้ตรงความหมายบนหน้า
  const visibleTotal = computed(() => visibleExpenses.value.reduce((sum, item) => sum + item.amountCents, 0))

  function resetForm() {
    form.value = emptyForm(); editingId.value = null; editingRevision.value = null
    errorMessage.value = ''; successMessage.value = ''
  }
  function editExpense(expense: DemoExpense) {
    resetForm()
    if (expense.status !== 'SUBMITTED') { errorMessage.value = 'แก้ไขได้เฉพาะรายจ่ายที่รออนุมัติ'; return }
    editingId.value = expense.id; editingRevision.value = expense.revision
    form.value = { category: expense.category, description: expense.description, amount: String(expense.amountCents / 100), expenseDate: expense.expenseDate,
      evidenceRef: expense.evidenceRef, evidence: expense.evidence ? { ...expense.evidence } : null }
  }
  function saveExpense() {
    errorMessage.value = ''; successMessage.value = ''
    try {
      // อ่านวันไทยใหม่ตอนบันทึก กันการเปิดแท็บค้างข้ามวัน; ผู้บันทึกมาจากตัวอย่าง ไม่รับจากช่องกรอก
      const now = new Date(); today.value = thaiToday(now)
      const editing = editingId.value !== null
      if (editing) {
        const index = expenses.value.findIndex(item => item.id === editingId.value)
        const current = expenses.value[index]
        if (!current || editingRevision.value === null) throw new Error('ไม่พบรายการที่ต้องการแก้ไข')
        expenses.value[index] = reviseDemoExpense(current, form.value, editingRevision.value, today.value, now.toISOString())
      } else {
        const id = Math.max(0, ...expenses.value.map(item => item.id)) + 1
        expenses.value.push(createDemoExpense(form.value, id, today.value, now.toISOString()))
      }
      resetForm()
      successMessage.value = editing ? 'บันทึกการแก้ไขแล้ว รายการยังรออนุมัติ' : 'เพิ่มรายจ่ายแล้ว สถานะรออนุมัติ'
    } catch (error) { errorMessage.value = (error as Error).message }
  }
  function reviewExpense(
    id: number,
    decision: ExpenseDecision,
    reason: string,
    expectedRevision: number,
  ): boolean {
    errorMessage.value = ''
    successMessage.value = ''

    try {
      // อ่านรายการล่าสุดจาก state ก่อนพิจารณา
      const index = expenses.value.findIndex(item => item.id === id)
      const current = expenses.value[index]
      if (!current) throw new Error('ไม่พบรายจ่ายที่ต้องการพิจารณา')

      // แทนที่ข้อมูลเมื่อ helper ตรวจผ่านแล้วเท่านั้น
      expenses.value[index] = reviewDemoExpense(
        current,
        decision,
        reason,
        expectedRevision,
        new Date().toISOString(),
      )

      successMessage.value = decision === 'APPROVED'
        ? 'อนุมัติรายจ่ายแล้ว'
        : 'บันทึกผลไม่อนุมัติแล้ว'
      return true
    } catch (error) {
      errorMessage.value = (error as Error).message
      return false
    }
  }

  return { expenses, today, form, editingId, search, categoryFilter, statusFilter, visibleExpenses, visibleTotal, errorMessage, successMessage,
    expenseCategories, expenseStatusLabels, resetForm, editExpense, saveExpense, reviewExpense }
}
