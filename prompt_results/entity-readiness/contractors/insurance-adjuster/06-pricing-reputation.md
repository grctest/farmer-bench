# 06 — Pricing and reputation

Verdict: **Partially functional**. Premium, subsidy and indemnity are derived from the calibrated RMA tables, the persisted policy and the observed harvest log — caller-supplied `aph`, price, rate, subsidy and claim amount are ignored and echoed. No counterparty standing band exists, so nothing can override an indemnity. The defect is in the measured-yield denominator: `indemnityCentsFromPolicy` averages harvested bushels over **all** planted acres of the crop for the year (harvest log + current stands), not the policy's insured acreage.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Premium from catalog | `enroll_insurance` → `rmaInsurancePremiumCents(crop, coverage, insuredAcres)` (`registry/insurance.ts:478-484`) | producer premium per acre × acres | source-verified |
| Caller premium inputs ignored | `ignoredArgs` list (`:449-457`) | `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` echoed | source-verified |
| Subsidy from published rate table | `INSURANCE_RATES.find(coveragePct)` (`:380-390`) | no caller value | source-verified |
| Insured acres bounded | `insuredAcresAuthority` (`:186-206`) | field-derived `farmAcreageForAid` / named fields | source-verified |
| Indemnity price basis | `indemnityCentsFromPolicy` (`insurance-engine.ts:376-405`) | policy `harvestPriceCentsPerBu` or RMA profile | source-verified |
| Indemnity cents integer | `indemnityCents` uses `Math.round` (`:334`) | safe integer | source-verified |
| Indemnity cannot exceed guarantee | `shortfall = max(0, guarantee - actual)` | capped by `APH × coverage × price × insuredAcres` | source-verified |
| Actual yield denominator | same, loop over `harvestLog` + `state.fields` stands of the crop | **all planted acres of the crop**, not `policy.insuredAcres`/`policy.fields` (H-3) | source-verified |
| Past APH from persisted history | `harvestYieldsBefore` (`:480-520`), `aphYieldFromHistory` | prior-year harvest only; ≥4 years otherwise profile APH | source-verified |
| Prevented-planting indemnity from policy | `insuranceGuaranteeCentsPerAcre` × `rmaPreventedPlantingFactor(crop)` × acres | derived | source-verified |
| Prevented-planting caller override ignored | `ignoredArgs` (`:1068-1072`) | `guaranteeCentsPerAcre`, `factor` echoed | source-verified |
| Non-crop premium derived | `nonCropRateForAsset` (`non-crop-insurance.ts:624`) | asset-class rate, not caller | source-verified |
| Non-crop sum insured bounded | `enroll_non_crop_policy` (`registry/insurance.ts:1541-1555`) | ≤ asset book value | source-verified |
| Non-crop loss derived from state | `resolveNonCropLoss`/`deriveNonCropLossCents` (`non-crop-insurance.ts:697-770`) | incident/event evidence; caller loss clamped; bare asset → `NO_LOSS_RECORD` | source-verified |
| Standing band cannot override | no reputation lookup in `insurance-engine.ts`, `non-crop-insurance.ts`, `registry/insurance.ts` | no such path | source-verified |
| Standing neutral | `INSURANCE_ADJUSTER_SERVICE.standingNeutral` | true | source-verified |
| Year-2 settlement double-pay guard | `settledYear === clock.yearIndex` (`insurance-night.ts:196-202`) | one settlement per policy-year | source-verified |
| One crop-year settlement | `settledCropYears` set (`insurance-night.ts:200+`) | duplicate policies consumed with a notice | source-verified |

## Trace

- **Tool/action & schema.** `enroll_insurance` derives `premiumCents` via `rmaInsurancePremiumCents` and stores the calibrated deadlines; `report_crop_loss` stores the notice; `claim_prevented_planting` computes the per-acre guarantee and factor; the non-crop tools compute premium/rate and bound sum insured.
- **Handler → engine.** `indemnityCents` (pure) ← `indemnityCentsFromPolicy`; `preventedPlantingCentsForCrop`; `nonCropPremiumCents`/`renewalPremiumCents`; `claimPayoutCents`.
- **Scheduler/Night.** `insuranceBillingNight` posts `policy.premiumCents` on `premiumDueDay`; `insuranceSettlementNight` posts `indemnityCentsFromPolicy` capped by the shared disaster-recovery room; `settleDueNonCropPremiums` bills on each policy's `renewalDay`; `settleDuePreventedPlanting` recomputes from the policy guarantee when it can recover the policy.
- **Observation/alert.** `get_insurance_status` publishes `totalPremiumCents`, the per-coverage premium ladder, guarantee ladder, APH source, and non-crop `coinsurancePct`; `insurance_premium_due` deadline carries `premiumCents`.
- **Ledger/NAV.** `insurance` debit / `cash` credit on premium; `cash` debit / `other_income` credit on indemnity.
- **Invariants.** `settledCents` must be a non-negative safe integer; paid claims require a covered, noticed, documented claim in the same year.

## Notes and gaps

- **H-3 (High):** `indemnityCentsFromPolicy` computes `actualBuPerAcre = harvestedBu / plantedAcres`, where `plantedAcres` sums every `harvestLog` row and current `cropStand` of the crop for the year. `policy.insuredAcres` (and the policy's `fields`) only scale the result. An uninsured field's yield therefore changes the payout on the insured acres; under- or over-insuring within the allowed farm ceiling produces the wrong loss measure. RMA measures production on the insured unit.
- **M-3 (Medium):** prevented-planting settlement re-derivation recovers the policy id with `dedupeKey.split('-')[0]` (`insurance-engine.ts:790`). `encodeURIComponent` does not escape `-`, so a policy id such as `POL-IA04` yields `POL` and the policy lookup misses; the scheduled `amountCents` is then trusted instead of recomputed from the persisted guarantee.
- The premium subsidy is priced in the calibrated table (`rmaProducerPremiumCentsPerAcre`); `lat.md/finance-night.md` still describes the ledger as "gross premium scaled by (1 − subsidyPct)", which is the opposite of the F16-13 fix (L-3).
