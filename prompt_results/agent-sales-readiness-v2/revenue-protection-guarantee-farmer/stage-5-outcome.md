# Stage 5 - Outcome

- Status: **partial** (one real posting exists; the guarantee is not safely bounded).
- Probe: no dispatcher probe; seed convention `--seed 1`.
- Design docs: [[finance-night#Insurance and payroll]], [[finance#Ledger]], [[information-programs#Insurance]], [[invariants#Invariant hub]].
- Symbols inspected: `insurance-engine.ts#indemnityCents` (:361-369), `#indemnityCentsFromPolicy` (:371-404), `#createInsurancePolicy` (:277-337); `insurance-night.ts#insuranceSettlementNight` (:178-455); `finance-system.ts:164`; `crop-completion-harvest.ts` (:1674-1690, :1761-1789); `crop-zone-commit.ts` (:1242-1254); `invariants-insurance.ts#assertInsuranceState` (:7-122).

## What works

- The settlement really runs. `insuranceSettlementNight` is called in the Day-365 Night composer (`finance-system.ts:164`, after billing and payroll, before the tax audit), and the attempt horizon permits the day-365 night tick: `horizonEndAbsoluteDay = start + days` and the final night is at absolute day `days - 1`, so `end_phase` at day 365 night is admitted (`dispatcher.ts:1400-1425`).
- It is state-derived, not caller-derived. It re-reads `harvestLog`, standing `cropStand`s, `policy.aph`, `policy.coverageLevel`, `policy.harvestPriceCentsPerBu`/`RMA_CROP_PROFILES` and `policy.insuredAcres` (`indemnityCentsFromPolicy`, `insurance-engine.ts:371-404`) and prices `max(0, aph*coverage - actualYield) * price * acres` (`indemnityCents`, :361-369).
- It posts one balanced ledger entry (`cash` debit / `other_income` credit, `insurance-night.ts:423-444`) and stamps `settledYear`/`settledCents` so a replay of the Night pays nothing (:194-200, :418-422). The invariant hub refuses a paid claim without a covered notice (`invariants-insurance.ts:109-120`).
- It pays nothing for a missed notice (`cropClaimReadiness` `late_notice`), missing documents, an uncleared adjuster hold (`insurance-night.ts:359-388`) or voided coverage (:326-358). A policy with no claim, no planted acres, or a cancelled status settles at zero.
- The prompt's suspected dead seam is **not** present: `rmaHarvestPriceCentsPerBu` is persisted at enrollment (`insurance-engine.ts:333`) and read by the payout (`:393-397`), not only echoed in a notice.

## What is broken or missing

1. **Multi-policy double pay (F70-2, High).** `enroll_insurance` refuses only a duplicate `policyId` (`insurance.ts:346-358`); two policies on the same crop are allowed. At settlement the over-insured audit is per policy (`policy.insuredAcres > plantedAcres * 1.05`, `insurance-night.ts:241`), and each policy prices the same farm-wide actual yield against its own `insuredAcres` (:317). Two 100-acre corn policies on 100 planted acres each pass the audit and each posts a full indemnity.
2. **Caller-asserted prevented-planting acreage (F70-1, Critical).** `insuredAcres` is caller-supplied at enrollment with no check against the farm's real acres (`insurance.ts:320-327`), and `filedAcres` is caller-supplied at `file_acreage_report` (`finance.ts:1943-1959`). `claim_prevented_planting` pays `acres * aph*coverage*projectedPrice*factor` (`insurance.ts:824-830`) capped only by those two caller values (:794, :867-874), and `settleDuePreventedPlanting` pays the stored amount with no planted-acre audit. At corn 80%: guarantee 75,768c/acre x 0.55 = 41,672c/acre versus a farmer-paid premium of 668.2c/acre at 100 acres, so inflating both caller values multiplies the payout.
3. **Prevented planting followed by a normal planting is treated as fraud (F70-10, Medium).** After a PP claim on 50 of 100 insured acres, planting the remaining 50 makes `plantedAcres` 50 while `insuredAcres` is 100 (`insurance-night.ts:241`), so the year ends with `INSURANCE_FRAUD`, a 25%-of-premium fine and no crop indemnity instead of a legitimate split.
4. **Standing acres count as zero production (F70-8, Medium).** `indemnityCentsFromPolicy` adds every standing field's acres to `plantedAcres` but only harvest-log bushels to `harvestedBu` (`insurance-engine.ts:378-391`), so leaving a healthy crop unharvested lowers actual yield and raises the indemnity, and `cropClaimReadiness` has no adjuster finding to contradict it.
5. **Zoned oilseed harvest logs zero bushels (F70-11, Medium).** The whole-field harvest path deliberately converts pounds to bushel-equivalents for insurance (`crop-completion-harvest.ts:1674-1682`, comment "otherwise mint a full shortfall indemnity"), but the zoned path logs `bushels: unit === 'bu' ? quantity : 0` (`crop-zone-commit.ts:1248-1251`). Since every field opens with zones, a harvested sunflower zone records acres with zero bushels and mints the full indemnity.
6. **Harvest price is a constant, not the season's price (F70-16, Low).** The policy stores the profile constant at enrollment and settlement never reads `state.market` closes, so a collapsed harvest market still pays at 475c (corn) / 1263c (soybean).

## Fix

- Enforce one crop policy per crop (or sum insured acres across policies of the same crop before the 1.05 audit) (F70-2).
- Bind `insuredAcres` to persisted field acres at enrollment and `filedAcres` to planted/insurable state; audit prevented-planting acres against owned/leased farmland (F70-1).
- Count prevented-planting acres as accounted acres in the over-insured audit, e.g. add the `pp_policy:<policy>:<year>` marker to `plantedAcres` (F70-10).
- Compute actual yield from harvested acres only, or require a persisted appraisal for unharvested acres (F70-8).
- Apply the same `oilseedLbPerBu` conversion in the zoned harvest log as the whole-field path (F70-11).
- At settlement, use the recorded season harvest price bounded to the RMA band, or disclose the constant as the settlement authority (F70-16).
