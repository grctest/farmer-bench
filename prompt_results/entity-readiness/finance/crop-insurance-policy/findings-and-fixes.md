# Crop insurance policy — findings and fixes

Severity legend as in the brief. **Counts: Critical 0 · High 0 · Medium 2 · Low 3.**

---

## CI-F1 (Medium) — Indemnity planted-acre denominator adds harvestLog acres and current cropStand acres without dedupe

- **Evidence class:** source-verified arithmetic; the resulting double count is not runtime-probed.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:264-292` (`indemnityCentsFromPolicy`), mirrored at `src/farmbench/engine/finance/insurance-night.ts:155-168`.
- **Why it matters:** `plantedAcres` is `sum(harvestLog.acres for crop) + sum(field.acres where field.cropStand.cropId === crop)`. Nothing removes a field id that appears in both sources. Any overlap inflates the denominator, lowers measured `actualBuPerAcre`, and increases the shortfall-based indemnity. Because the payout is `shortfall * price * insuredAcres`, an inflated denominator is a direct overpayment path.
- **Exact fix:** compute planted acres from a single field-id set, e.g. `new Map<string, number>()` keyed by field id, taking harvested acres for harvested fields and standing acres otherwise; or derive harvested bushels and acres strictly from `harvestLog` and only add standing fields not present there.
- **Regression scenarios:**
  - Positive: a field of 100 acres harvested at 150 bu/ac with a 180 bu/ac APH × 0.8 coverage produces one shortfall (not a doubled acreage) and the expected indemnity.
  - Negative: a second Night after harvest does not change the indemnity (denominator stable).

## CI-F2 (Medium) — `insurance_maintained` covenant treats a policy as inactive after its premium-due day

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:31-48` (`cropPolicyActiveFor`), used by `covenantInputsFromState` (`lender.ts:928`) and `checkLenderCovenants` (`lender.ts:972`).
- **Why it matters:** the active filter requires `state.clock.day <= policy.premiumDueDay` (227). Coverage remains in force for the crop year (`cropPolicyCoversDay`, `insurance-engine.ts:151-162`) and the lender covenant is checked on day 306. A farm with valid coverage but no current-day activity flag will show the covenant as breached from day 228, producing a waiver fee, rate step-up, and possible covenant default.
- **Exact fix:** base the covenant on `cropPolicyCoversDay(policy, yearIndex, day) && policy.settledYear !== yearIndex && policy.status !== 'cancelled'`; do not require `day <= premiumDueDay`. If unpaid premium should matter, check `premiumBilledYearIndex`/outstanding premium separately.
- **Regression scenarios:**
  - Positive: on day 306 a policy enrolled for the current year satisfies `insurance_maintained`.
  - Negative: a cancelled or wrong-crop policy still fails it.

## CI-F3 (Low) — `createInsurancePolicy` legacy deadline defaults disagree with the live RMA calendar

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:197-201` vs `src/farmbench/engine/calibrated-finance.ts:216-221`.
- **Why it matters:** the fallback defaults are 15/137/200, while the live tool and settlement use 74/196/227. Any caller constructing a policy without `deadlines` (tests, other subsystems) gets a materially different calendar. The prompt's 15/137/200 premise refers to this dead fallback, not the live tool.
- **Exact fix:** make the defaults `RMA_DEADLINES` (or require `deadlines` and delete the fallback), so there is one calendar authority.
- **Regression scenarios:**
  - Positive: a policy created without explicit deadlines has the same due days as one created by `enroll_insurance`.
  - Negative: an explicit `deadlines` argument still overrides.

## CI-F4 (Low) — Insurance adjuster is standing-neutral, so claims carry no reputation consequence

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/insurance-engine.ts:66-89` (`INSURANCE_ADJUSTER_SERVICE`).
- **Why it matters:** `standingNeutral: true` is deliberate, but it means a fraudulent or frivolous claim changes no reputation, unlike sales and lender defaults. The brief's reputation stage is therefore only partially present.
- **Exact fix:** if intended, keep neutral and document it in `get_insurance_status`; otherwise call `adjustReputation` on a denied/fraudulent claim through a named insurance counterparty.
- **Regression scenarios:**
  - Positive: a fraud-denied claim either records a documented reputation hit or clearly reports `standingEffect: none`.
  - Negative: a clean settled claim never changes standing.

## CI-F5 (Low) — A blocked claim consumes the policy year before the agent can cure it

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance/insurance-night.ts:316-339`.
- **Why it matters:** when `cropClaimReadiness` is false the policy is stamped `settledYear = yearIndex` with zero cents. Recovery depends on the denial notice and a successful appeal (`insuranceAppealDecision`, 60-day window). Without an appeal the indemnity is gone and the policy cannot re-settle the same year.
- **Exact fix:** either leave the policy unsettled for a documented cure window, or ensure the denial notice always names the appeal tool and the deadline (it currently only exists when `claimLossDay` was recorded).
- **Regression scenarios:**
  - Positive: a missing-document denial followed by a complete appeal pays the denied amount once.
  - Negative: a second settlement pass cannot double-pay the same policy year.
