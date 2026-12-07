import type { DemoInvoice } from '../composables/useDemoBilling'
import { dateNumber } from './demoBilling.ts'

export type BillingDocumentKind = 'INVOICE' | 'RECEIPT'
export interface DemoBillingDocument {
  kind: BillingDocumentKind
  asOf: string
  invoice: Omit<DemoInvoice, 'proof'>
  lateCents: number
  totalCents: number
}

export function createBillingDocument(invoice: DemoInvoice, kind: BillingDocumentKind, lateCents: number, asOf: string): DemoBillingDocument {
  dateNumber(asOf)
  if (kind !== 'INVOICE' && kind !== 'RECEIPT') throw new Error('ชนิดเอกสารไม่ถูกต้อง')
  if (kind === 'RECEIPT' && !invoice.payment) throw new Error('ออกใบเสร็จได้หลังยืนยันรับชำระแล้วเท่านั้น')
  const fee = invoice.payment?.lateCents ?? lateCents
  const amount = invoice.payment?.amountCents
    ?? (invoice.checkoutSettlement
      ? invoice.checkoutSettlement.remainingCents + (invoice.kind === 'CHECKOUT_FINAL' ? fee : 0)
      : invoice.baseCents + fee)
  if (![fee, amount].every(value => Number.isSafeInteger(value) && value >= 0)) throw new Error('ยอดเอกสารไม่ถูกต้อง')
  // คัดลอกข้อมูลลงเอกสาร ไม่แนบรูปสลิป และไม่อ้าง object ย่อยเดิม เพื่อให้ preview คงยอด ณ ตอนเปิด
  const { proof, ...rest } = invoice
  return {
    kind, asOf, lateCents: fee, totalCents: amount,
    invoice: {
      ...rest,
      water: { ...invoice.water },
      electricity: { ...invoice.electricity },
      payment: invoice.payment ? { ...invoice.payment } : null,
      checkoutSettlement: invoice.checkoutSettlement ? { ...invoice.checkoutSettlement } : null,
    },
  }
}
