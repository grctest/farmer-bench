# Findings and fixes

Originally: no Critical, High or Medium finding was established from source;
three Low findings. Enhancement pass: those three are confirmed and one Medium
was added (NEW-01).

## F-01 (Low) — `paymentDueDay` is published but never read

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/land-enterprises.ts:71,104,139,218`
  (`paymentDueDay`), payment booked at `:229-246`.
- **Why it matters:** the bands and the enrollment advertise a payment day (30)
  that no code honours; the payment posts at enrollment. `paymentAuthority:
  'enrollment'` suggests this is intentional, but the field is dead metadata an
  agent may plan around.
- **Exact fix:** either post the annual payment in the Night sweep on
  `paymentDueDay` (and drop the synchronous posting), or remove `paymentDueDay`
  from the bands/enrollment and document "paid at enrollment".
- **Positive regression:** after enrollment, the payment ledger entry exists
  exactly once and its posted day equals `paymentDueDay` (if honoured).
- **Negative regression:** a second enrollment in the same year posts no second
  payment.
- Re-verified: `land-enterprises.ts:71,104,139,218`; a grep for `paymentDueDay`
  over `src/farmbench` returns only `land-enterprises.ts` (definition, band,
  record field, write) - no reader (source-verified).

## F-02 (Low) — Duplicate/existing-use guard reads pre-sweep field state

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/land-enterprises.ts:196-204` reads
  `state.fields`; `swept.fields` is computed at `:178`.
- **Why it matters:** if an enrollment expired this year, the sweep (`:301-338`)
  clears `enterpriseUse`/`enrolledAcres` in `swept`, but the guard inspects the
  un-swept `state.fields`, so a same-call re-enroll can spuriously return
  `PRECONDITION_FAILED`.
- **Exact fix:** use `swept.fields` instead of `state.fields` in the guard.
- **Positive regression:** re-enrolling a field whose prior easement expired in
  the same call succeeds.
- **Negative regression:** re-enrolling a field with an active easement still
  returns `PRECONDITION_FAILED`.
- Re-verified: `swept` is computed at `land-enterprises.ts:178`, and the guard
  at `:196-204` still reads `state.fields` rather than `swept.fields`
  (source-verified).

## F-03 (Low) – Land NAV is not marked down for the cropping restriction

- **Evidence class:** source-verified (intent unverified)
- **Symbol:** `src/farmbench/engine/scoring.ts:604` `landMarketValueCents(state)`
  versus the excluded `landEnterpriseReceivable` (`:107,698,748`).
- **Why it matters:** encumbered land is valued at full cropland value while the
  compensating payment is excluded from assets. This may be intentional (the
  easement payment is the compensation), but it is not documented as a NAV
  decision.
- **Exact fix:** if intended, document it beside the `landEnterprise` haircut
  note in `scoring.ts`; if not, apply an easement haircut to the affected acres.
- **Positive regression:** NAV with an active easement equals NAV without it
  plus the documented treatment (no silent change).
- **Negative regression:** removing the easement does not increase NAV twice.
- Re-verified: `scoring.ts:604` uses `landMarketValueCents` (`:1223-1233`,
  tenure-owned market value only) and `landEnterpriseReceivable` (`:698`) is
  enumerated in the breakdown but excluded from `total` (`:700-722`)
  (source-verified). Intent remains unverified.

## New findings (enhancement pass)

## NEW-01 (Medium) - Duty-breach clawback is capped at cash and the remainder is forgiven

- **Severity:** Medium (economically exploitable, hidden state)
- **Evidence class:** source-verified
- **Location:** `engine/land-enterprises.ts:492-530` (`advanceLandEnterpriseNight`)
- **Why it matters:** the breach penalty is `Math.min(next.finance.cashCents, round(annualPaymentCents * 0.2 * breached / totalDuties))`, and the duty is then marked `breached: true` unconditionally. If the farm holds less cash than the penalty at the night tick, only the available cash is clawed back and the rest is never collected - the breach marker prevents any retry. An agent can deliberately stay cash-poor on the night of the due day and keep the unclawed share. The notice at `:538-551` records only the truncated amount; nothing records the uncollected remainder.
- **Exact fix:** post the unpaid remainder to `accounts_payable` (or a land-enterprise receivable) exactly as `transfers-night.ts:348-385` does for the CRP breach fine, or mark the duty `breached` only after the full penalty is collected; keep the cash debit capped for solvency.
- **Positive regression:** zero cash + unhonoured duty leaves cash at zero, a payable equal to the unpaid clawback, and NAV lower by that payable; with sufficient cash there is no payable.
- **Negative regression:** a second night pass does not claw back the same duty again (once the payable is recorded), and an honoured duty is never clawed back.

## Enhancement pass summary

- F-01: Confirmed (Low; `paymentDueDay` has no reader).
- F-02: Confirmed (Low; guard reads pre-sweep `state.fields`).
- F-03: Confirmed (Low; NAV intent still undocumented - intent unverified).
- NEW-01: New (Medium; cash-capped breach clawback is forgiven permanently).
- Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.
