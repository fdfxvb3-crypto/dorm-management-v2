<!-- หน้า /checkouts เป็นขั้นตอนปิดสัญญา; การคำนวณแยกอยู่ useDemoCheckout.ts -->
<script setup lang="ts">
import { money } from '~/utils/demoBilling'
import { useDemoCheckout } from '~/composables/useDemoCheckout'

// หน้าใช้ state และฟังก์ชันจาก composable เพื่อให้เชื่อมข้อมูลห้อง สัญญา และบิลชุดเดียวกัน
const {
  activeRentals, closedRentals, records, form, returnDateLimit, selectedRental,
  checkoutForRental, errorMessage, successMessage, preview, pendingRefunds, refundForms, selectRental, checkQuote, completeCheckout, confirmRefund,
} = useDemoCheckout()
</script>

<template>
  <main class="checkout-page">
    <NuxtLink to="/">กลับหน้าแรก</NuxtLink>
    <h1>คืนห้อง</h1>
    <form v-if="activeRentals.length" class="panel" @submit.prevent="checkQuote">
      <h2>ข้อมูลคืนห้อง</h2>

      <!-- เลือกสัญญาเพื่อให้ selectRental เติมอัตราจากบิลล่าสุดหรือค่าที่หน้าบิลตั้งไว้ -->
      <label>
        สัญญาที่ต้องการปิด
        <select v-model="form.rentalId" required @change="selectRental">
          <option value="" disabled>เลือกห้องและผู้เช่า</option>
          <option v-for="rental in activeRentals" :key="rental.id" :value="rental.id">
            #{{ rental.id }} · ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}
          </option>
        </select>
      </label>

      <label>
        วันที่คืนห้อง
        <input v-model="form.returnDate" type="date" :min="returnDateLimit" :max="returnDateLimit" required>
      </label>

      <section v-if="selectedRental" aria-labelledby="unbilled-units-heading">
        <h3 id="unbilled-units-heading">หน่วยน้ำไฟที่ยังไม่เคยออกบิล</h3>
        <p>กรอกจำนวนหน่วยที่ใช้หลังจากบิลล่าสุดถึงวันคืนห้อง</p>
        <div class="fields">
          <label>หน่วยน้ำ <input v-model="form.waterUnits" type="number" min="0" step="1" required></label>
          <label>หน่วยน้ำที่ใช้ <input v-model="form.waterRate" type="number" min="0" step="0.01" required></label>
          <label>หน่วยไฟ <input v-model="form.electricityUnits" type="number" min="0" step="1" required></label>
          <label>หน่วยไฟที่ใช้ <input v-model="form.electricityRate" type="number" min="0" step="0.01" required></label>
        </div>
      </section>

      <section v-if="selectedRental" aria-labelledby="final-cost-heading">
        <div class="fields">
          <label>ค่าเสียหาย (บาท) <input v-model="form.damage" type="number" min="0" step="0.01" required></label>
          <label>ค่าใช้จ่ายอื่น (บาท) <input v-model="form.other" type="number" min="0" step="0.01" required></label>
        </div>
        <label>หมายเหตุ
          <textarea v-model="form.note" maxlength="1000" rows="3"></textarea>
        </label>
      </section>

      <button type="submit" class="secondary">ตรวจยอดจากระบบ</button>

      <section v-if="preview.data" class="quote" aria-labelledby="settlement-heading" aria-live="polite">
        <h3 id="settlement-heading">สรุปยอดก่อนปิดสัญญา · อยู่ครบ {{ preview.data.monthsStayed }} เดือน</h3>
        <dl>
          <div><dt>บิลค้างรวมค่าปรับถึงวันคืน</dt><dd>{{ money(preview.data.priorDebtCents) }}</dd></div>
          <div><dt>เงินประกันส่วนที่ยังค้างชำระ</dt><dd>{{ money(preview.data.securityDueCents) }}</dd></div>
          <div><dt>น้ำ {{ preview.data.water.units }} หน่วย × {{ money(preview.data.water.rateCents) }}/หน่วย</dt><dd>{{ money(preview.data.water.amountCents) }}</dd></div>
          <div><dt>ไฟ {{ preview.data.electricity.units }} หน่วย × {{ money(preview.data.electricity.rateCents) }}/หน่วย</dt><dd>{{ money(preview.data.electricity.amountCents) }}</dd></div>
          <div><dt>ค่าเสียหายและค่าอื่น</dt><dd>{{ money(preview.data.damageCents + preview.data.otherCents) }}</dd></div>
          <div><dt>ยอดหนี้ทั้งหมดก่อนหักประกัน</dt><dd>{{ money(preview.data.totalDebtCents) }}</dd></div>
          <div><dt>เงินประกันที่ถืออยู่</dt><dd>{{ money(preview.data.heldDepositCents) }}</dd></div>
          <div><dt>ริบเงินประกัน</dt><dd>{{ money(preview.data.forfeitedCents) }}</dd></div>
          <div><dt>ใช้ประกันหักหนี้</dt><dd>{{ money(preview.data.appliedCents) }}</dd></div>
          <div><dt>ยอดคงเหลือที่จะออกบิลให้ชำระที่หน้าออกบิล</dt><dd>{{ money(preview.data.debtRemainingCents) }}</dd></div>
          <div><dt>ต้องคืนเงินจริง</dt><dd>{{ money(preview.data.refundDueCents) }}</dd></div>
        </dl>

        <p v-if="preview.data.debtRemainingCents > 0">ระบบจะสร้างบิลยอดคงเหลือให้อัตโนมัติหลังปิดสัญญา แล้วไปรับชำระเต็มยอดพร้อมหลักฐานที่หน้าออกบิล</p>
        <p v-if="preview.data.refundDueCents > 0">เงินประกันส่วนที่ต้องคืนจะยืนยันแยกด้านล่าง ห้องจะยังถูกกันไว้จนกว่าหนี้และเงินคืนจะเคลียร์ครบ</p>
        <p v-if="preview.data.debtRemainingCents === 0 && preview.data.refundDueCents === 0">ยอดเคลียร์ครบและไม่มีเงินประกันค้างคืน ห้องจะว่างตั้งแต่วันถัดจากวันคืน</p>
        <button type="button" class="primary" @click="completeCheckout">ยืนยันปิดสัญญาและออกบิลยอดคงเหลือ</button>
      </section>

      <p v-else-if="form.rentalId" role="status">{{ preview.error }}</p>
      <p v-if="errorMessage" role="alert" class="error">{{ errorMessage }}</p>
    </form>
    <p v-else class="panel">ไม่มีสัญญาปัจจุบันให้คืนห้อง</p>
    <p v-if="successMessage" role="status">{{ successMessage }}</p>

    <section v-if="pendingRefunds.length" class="panel" aria-labelledby="pending-refunds-heading">
      <h2 id="pending-refunds-heading">ยืนยันคืนเงินประกัน</h2>
      <p>กรอกยอดที่คืนจริงและหลักฐานอ้างอิง ห้องจะว่างเมื่อคืนเงินจริงและหนี้บิลค้างเคลียร์ครบแล้ว</p>
      <form v-for="record in pendingRefunds" :key="record.id" class="refund-form" @submit.prevent="confirmRefund(record.id)">
        <h3>ห้อง {{ record.roomNumber }} · {{ record.tenantName }} · คืน {{ money(record.refundDueCents) }}</h3>
        <label>ยอดคืนเงินจริง (บาท)
          <input v-model="refundForms[record.id]!.amount" type="number" min="0" step="0.01" required>
        </label>
        <label>หลักฐานคืนเงินจริง
          <input v-model="refundForms[record.id]!.evidenceRef" minlength="3" maxlength="200" required>
        </label>
        <button type="submit" class="primary">ยืนยันคืนเงินจริง</button>
      </form>
    </section>
    <p v-if="errorMessage" role="alert" class="error">{{ errorMessage }}</p>

    <section class="panel">
      <h2>ประวัติการคืนห้อง</h2>
      <p v-if="!closedRentals.length">ยังไม่มีประวัติคืนห้อง</p>
      <article v-for="rental in closedRentals" :key="rental.id">
        <h3>ห้อง {{ rental.roomNumber }} · {{ rental.tenantName }}</h3>
        <p>สัญญา #{{ rental.id }} · {{ rental.startDate }} ถึง {{ rental.returnDate }}</p>
        <template v-if="checkoutForRental(rental.id)">
          <p>คืนห้อง #{{ checkoutForRental(rental.id)?.id }} · น้ำ {{ checkoutForRental(rental.id)!.water.units }} หน่วย = {{ money(checkoutForRental(rental.id)!.water.amountCents) }} · ไฟ {{ checkoutForRental(rental.id)!.electricity.units }} หน่วย = {{ money(checkoutForRental(rental.id)!.electricity.amountCents) }}</p>
          <p>รับหนี้แล้ว {{ money(checkoutForRental(rental.id)!.debtCollectedCents) }} · หนี้คงเหลือ {{ money(checkoutForRental(rental.id)!.debtRemainingCents) }} · ริบประกัน {{ money(checkoutForRental(rental.id)!.forfeitedCents) }} · ใช้หักหนี้ {{ money(checkoutForRental(rental.id)!.appliedCents) }} · คืน {{ money(checkoutForRental(rental.id)!.refundDueCents) }} · {{ checkoutForRental(rental.id)!.refundDueCents === 0 ? 'ไม่มียอดคืน' : checkoutForRental(rental.id)!.refundStatus === 'PENDING' ? 'รอคืนเงินจริง' : 'คืนแล้ว' }}</p>
          <p v-if="checkoutForRental(rental.id)!.note">หมายเหตุ: {{ checkoutForRental(rental.id)!.note }}</p>
          <p>อ้างอิงรับเงินประกัน {{ checkoutForRental(rental.id)!.depositEvidenceRef || '—' }} · รับหนี้ {{ checkoutForRental(rental.id)!.paymentEvidenceRef || '—' }} · คืนประกัน {{ checkoutForRental(rental.id)!.refundEvidenceRef || '—' }}</p>
        </template>
      </article>
    </section>
  </main>
</template>

<style scoped>
.checkout-page { max-width: 64rem; margin-inline: auto; padding: 2rem 1rem; font-family: system-ui, sans-serif; color: #0f172a; }
.panel, .quote, article { margin-block: 1rem; padding: 1rem; border: 1px solid #cbd5e1; border-radius: .75rem; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: .75rem; }
label { display: grid; gap: .35rem; margin-block: .5rem; }
input, select, button { min-width: 0; padding: .55rem; border: 1px solid #64748b; border-radius: .35rem; font: inherit; }
input[readonly] { background: #f1f5f9; }
button { cursor: pointer; }
.primary { margin-top: .75rem; background: #1e40af; color: white; }
.error { color: #b91c1c; }
dl > div { display: flex; justify-content: space-between; gap: 1rem; padding-block: .3rem; border-bottom: 1px solid #e2e8f0; }
dd { margin: 0; font-variant-numeric: tabular-nums; }
</style>
