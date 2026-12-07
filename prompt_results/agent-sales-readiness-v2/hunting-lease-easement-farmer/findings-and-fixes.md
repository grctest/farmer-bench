# Findings and fixes — hunting-lease-easement farmer

Counts: **Critical 0 · High 0 · Medium 2 · Low 1**.

---

## F67-1 (Medium) — Full annual payment is booked at enrollment while the term expires at the year boundary

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:205-246` (full payment at enrollment), `:219` (`expiresYearIndex: clock.yearIndex`), `:302-338` (sweep at next year start).
- **Why it matters:** a field enrolled on day 350 is paid the same annual amount as one enrolled on day 1 but is committed for only a few days before the sweep frees it. Combined with the season being over, this is an economically exploitable "free" payment each year. The payment is not prorated to remaining days.
- **Fix:** prorate the payment to the remaining season (`annualPaymentCents × (365 - day + 1)/365`) at enrollment, or set `expiresYearIndex` to one full year ahead (`yearIndex + 1`) so the commitment matches the payment.
- **Positive regression:** day-1 enrollment pays the full annual amount and is active all year.
- **Negative regression:** a duplicate active enrollment on the same field is still refused (`PRECONDITION_FAILED`).

---

## F67-2 (Medium) — Partial enrollment is not fenced from whole-field planting

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:247-263` (enterpriseUse only when fully committed); `src/farmbench/tools/registry-work-order-planting.ts:594-604` (whole-field gate checks only `enterpriseUse`); zoned gate `src/farmbench/engine/zone-fanout.ts:40-61`.
- **Why it matters:** with `enrolledAcres < field.acres`, `enterpriseUse` stays undefined, so a whole-field plant order can book crops over the committed acres. Only the zoned path is size-gated. The land enterprise is therefore not truly removing those acres.
- **Fix:** in `createPlantingWorkOrder` (and the harvest equivalent), call `rejectOversizedCroppingOrder(field, requestedAcres, 'plant')` instead of relying on `enterpriseUse`, so partial commitments are enforced on every order shape.
- **Positive regression:** a field with 10 of 40 acres enrolled accepts a 30-acre order and rejects 31.
- **Negative regression:** a fully committed field still rejects any plant order with the `terminate_land_enterprise` hint.

---

## F67-3 (Low) — `paymentDueDay` is stored but never used to time the payment

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/land-enterprises.ts:71, 80, 139, 218` (stored), payment posted at enrollment `:229-246`.
- **Why it matters:** the published day-30/60 payment schedule is dead metadata; payment is immediate at enrollment. An agent reading `paymentDueDay` would expect later cash.
- **Fix:** either remove `paymentDueDay` from the record/bands, or defer the cash posting to that day via a scheduled item and a Night settlement.
- **Positive regression:** status and bands report a payment day that matches when cash actually moves.
- **Negative regression:** no double posting if both enrollment and the scheduled payment somehow run.
