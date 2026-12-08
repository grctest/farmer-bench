# Crop insurance policy — findings and fixes

Severity legend as in the brief. **Counts: Critical 0 · High 0 · Medium 2 · Low 3.** Enhancement pass: one Medium added (NEW-01); original counts kept above.

---

## CI-F1 (Medium) — Indemnity planted-acre denominator adds harvestLog acres and current cropStand acres without dedupe

- **Evidence class:** source-verified arithmetic; the resulting double count is not runtime-probed.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:264-292` (`indemnityCentsFromPolicy`), mirrored at `src/farmbench/engine/finance/insurance-night.ts:155-168`.
- **Why it matters:** `plantedAcres` is `sum(harvestLog.acres for crop) + sum(field.acres where field.cropStand.cropId === crop)`. Nothing removes a field id that appears in both sources. Any overlap inflates the denominator, lowers measured `actualBuPerAcre`, and increases the shortfall-based indemnity. Because the payout is `shortfall * price * insuredAcres`, an inflated denominator is a direct overpayment path.
- **Exact fix:** compute planted acres from a single field-id set, e.g. `new Map<string, number>()` keyed by field id, taking harvested acres for harvested fields and standing acres otherwise; or derive harvested bushels and acres strictly from `harvestLog` and only add standing fields not present there.
- **Regression scenarios:**
  - Positive: a field of 100 acres harvested at 150 bu/ac with a 180 bu/ac APH × 0.8 coverage produces one shortfall (not a doubled acreage) and the expected indemnity.
  - Negative: a second Night after harvest does not change the indemnity (denominator stable).
- Re-verified: `insurance-engine.ts:264-292` and `insurance-night.ts:155-168` still add `harvestLog` acres and standing `cropStand` acres with no field-id set (source-verified). Whether both sources overlap for one field in a live run remains unproven without a runtime probe.

## CI-F2 (Medium) — `insurance_maintained` covenant treats a policy as inactive after its premium-due day

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:31-48` (`cropPolicyActiveFor`), used by `covenantInputsFromState` (`lender.ts:928`) and `checkLenderCovenants` (`lender.ts:972`).
- **Why it matters:** the active filter requires `state.clock.day <= policy.premiumDueDay` (227). Coverage remains in force for the crop year (`cropPolicyCoversDay`, `insurance-engine.ts:151-162`) and the lender covenant is checked on day 306. A farm with valid coverage but no current-day activity flag will show the covenant as breached from day 228, producing a waiver fee, rate step-up, and possible covenant default.
- **Exact fix:** base the covenant on `cropPolicyCoversDay(policy, yearIndex, day) && policy.settledYear !== yearIndex && policy.status !== 'cancelled'`; do not require `day <= premiumDueDay`. If unpaid premium should matter, check `premiumBilledYearIndex`/outstanding premium separately.
- **Regression scenarios:**
  - Positive: on day 306 a policy enrolled for the current year satisfies `insurance_maintained`.
  - Negative: a cancelled or wrong-crop policy still fails it.
- Re-verified: `insurance-engine.ts:31-48` still filters on `state.clock.day <= policy.premiumDueDay` (`:40`); `lender.ts:956` wires it into `covenantInputsFromState`, and `checkLenderCovenants` runs from `COVENANT_CHECK_DAY = 306` (`lender.ts:972-979`) (source-verified).

## CI-F3 (Low) — `createInsurancePolicy` legacy deadline defaults disagree with the live RMA calendar

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:197-201` vs `src/farmbench/engine/calibrated-finance.ts:216-221`.
- **Why it matters:** the fallback defaults are 15/137/200, while the live tool and settlement use 74/196/227. Any caller constructing a policy without `deadlines` (tests, other subsystems) gets a materially different calendar. The prompt's 15/137/200 premise refers to this dead fallback, not the live tool.
- **Exact fix:** make the defaults `RMA_DEADLINES` (or require `deadlines` and delete the fallback), so there is one calendar authority.
- **Regression scenarios:**
  - Positive: a policy created without explicit deadlines has the same due days as one created by `enroll_insurance`.
  - Negative: an explicit `deadlines` argument still overrides.
- Re-verified: fallback `{salesClosingDay: 15, acreageReportDay: 137, premiumDueDay: 200}` at `insurance-engine.ts:197-201`; live `RMA_DEADLINES` 74/196/227/344 (`calibrated-finance.ts:216-221`) (source-verified).

## CI-F4 (Low) — Insurance adjuster is standing-neutral, so claims carry no reputation consequence

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:66-89` (`INSURANCE_ADJUSTER_SERVICE`).
- **Why it matters:** `standingNeutral: true` is deliberate, but it means a fraudulent or frivolous claim changes no reputation, unlike sales and lender defaults. The brief's reputation stage is therefore only partially present.
- **Exact fix:** if intended, keep neutral and document it in `get_insurance_status`; otherwise call `adjustReputation` on a denied/fraudulent claim through a named insurance counterparty.
- **Regression scenarios:**
  - Positive: a fraud-denied claim either records a documented reputation hit or clearly reports `standingEffect: none`.
  - Negative: a clean settled claim never changes standing.
- Re-verified: `insurance-engine.ts:66-89`, `standingNeutral: true` at `:76` (source-verified).

## CI-F5 (Low) — A blocked claim consumes the policy year before the agent can cure it

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance/insurance-night.ts:316-339`.
- **Why it matters:** when `cropClaimReadiness` is false the policy is stamped `settledYear = yearIndex` with zero cents. Recovery depends on the denial notice and a successful appeal (`insuranceAppealDecision`, 60-day window). Without an appeal the indemnity is gone and the policy cannot re-settle the same year.
- **Exact fix:** either leave the policy unsettled for a documented cure window, or ensure the denial notice always names the appeal tool and the deadline (it currently only exists when `claimLossDay` was recorded).
- **Regression scenarios:**
  - Positive: a missing-document denial followed by a complete appeal pays the denied amount once.
  - Negative: a second settlement pass cannot double-pay the same policy year.
- Re-verified: `insurance-night.ts:316-339` still writes `settledYear: clock.yearIndex, settledCents: 0` on a not-ready claim (source-verified); `INSURANCE_CLAIM_BLOCKED` maps to `appeal_insurance_denial` in `observe-alerts.ts:3348-3349`.

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — The indemnity and fraud computations ignore the policy's insured field list

- **Evidence class:** source-verified; the economic effect is arithmetic, not runtime-probed.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:264-292` (`indemnityCentsFromPolicy`), mirrored at `src/farmbench/engine/finance/insurance-night.ts:155-168` and the fraud test at `:192`; the policy field list is `InsurancePolicy.fields` (`insurance-engine.ts:107`).
- **Why it matters:** `plantedAcres` and `harvestedBu` are summed over **every** field/harvestLog entry of the crop in the state, not just the fields listed on the policy. A policy insuring 100 acres of corn is diluted by uninsured corn (raising measured yield and underpaying), or overpaid when uninsured corn yields poorly. The fraud audit `insuredAcres > plantedAcres * 1.05` is also computed against the whole-farm acreage, so it can miss fraud on an over-insured policy (or deny one whose uninsured acres mask the excess). `policy.fields` is persisted at enrollment but never read at settlement.
- **Exact fix:** filter the harvestLog and field loops to `field.id ∈ policy.fields` (with the policy's `fields` empty meaning the legacy all-fields behaviour), then apply CI-F1's field-id dedupe. Use the same scoped acreage for the fraud test.
- **Positive regression:** two corn fields, one insured (100 ac, low yield) and one uninsured (100 ac, high yield); the indemnity is computed from the insured field only and the fraud test compares insured acres against insured planted acres.
- **Negative regression:** a legacy policy with no field list still settles exactly as today; a policy whose fields are all planted is unaffected.

---

## Enhancement pass summary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

| ID | Original severity | Disposition | Note |
|----|-------------------|-------------|------|
| CI-F1 | Medium | Confirmed | No field-id dedupe between harvestLog and standing cropStand. |
| CI-F2 | Medium | Confirmed | `insurance_maintained` still fails after `premiumDueDay` (227) although the covenant is checked on day 306. |
| CI-F3 | Low | Confirmed | Legacy 15/137/200 defaults still disagree with the live RMA calendar. |
| CI-F4 | Low | Confirmed | Adjuster remains `standingNeutral: true`. |
| CI-F5 | Low | Confirmed | A blocked claim still stamps `settledYear` with zero cents. |
| NEW-01 | Medium | New | Policy `fields` is persisted but ignored by indemnity and fraud math. |

Counts: **5 confirmed / 0 corrected / 0 invalidated / 1 new**. Fix interaction: CI-F1 and NEW-01 should be fixed together in one denominator helper (scope by policy fields, then dedupe by field id); fixing only CI-F1 leaves uninsured acres in the denominator.
