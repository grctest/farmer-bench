# Stage 3 — Pricing and settlement math

**Stage verdict:** Partially functional (live integer-cent pricing from persisted state; acre-basis defects CI-A/CI-B). **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `enroll_insurance` (premium quote), `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`. |
| Exact schema | Generated from handler keys; `appeal_insurance_denial` declares `policyId`, `claimId`, plus caller overrides (`deniedCents`, `lossDay`, `appealDay`, `evidenceComplete`, `windowDays`) that are all echoed in `ignoredArgs`. |
| Handler | `insurance.ts#insuranceToolEntries` — all four crop-insurance handlers. |
| Engine mutation / pricer | `insurance-engine.ts#indemnityCents` (Math.round, integer cents), `#indemnityCentsFromPolicy`, `#preventedPlantingCents` (factor default 0.55), `#preventedPlantingCentsForCrop` (`rmaPreventedPlantingFactor` = 0.55 corn / 0.60 soybean), `#insuranceSubsidyCents`, `#rmaInsurancePremiumCents`. |
| Night caller | `insurance-night.ts#insuranceSettlementNight` calls `indemnityCentsFromPolicy(next, policy)` at line ~317 (live at year-end settlement); `insurance-engine.ts#deniedIndemnityForPolicy` reuses it for appeal denied amount. `claim_prevented_planting` calls `preventedPlantingCentsForCrop` and schedules a `prevented_planting_payment` item settled by `settleDuePreventedPlanting`. |
| Persisted state & invariants | `policy.settledYear`/`settledCents`, scheduled item + funds claim/acres keys; `assertInsuranceState` rejects non-integer/negative `settledCents` and paid claims without noticed/documented coverage. |
| Ledger/NAV | Indemnity posted `cash` debit / `other_income` credit via `applyEffects` or `postLedgerEntry`; NAV sees it through cash, not a standalone insurance bucket. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Indemnity live at settlement | `insuranceSettlementNight` computes `indemnityCentsFromPolicy(next, policy)` and posts a balanced `cash`/`other_income` entry. | source-verified |
| Integer cents & bounded inputs | `indemnityCents` uses `Math.round(shortfall * priceCents * acres)`; `insuranceSubsidyCents` rejects non-safe-integer/negative gross and out-of-range subsidy; `rmaInsurancePremiumCents` rejects negative/non-finite acres. | source-verified |
| Published constants | Projected/harvest price, APH, premium and 0.55/0.60 factor from `RMA_CROP_PROFILES`; no caller label enters. `appeal_insurance_denial` ignores caller amount/date/evidence overrides. | source-verified |
| Prevented-planting path | `preventedPlantingCentsForCrop(acres, guaranteeCentsPerAcre, crop)` uses `rmaPreventedPlantingFactor`; acres bounded by filed acreage, policy insured acres and cumulative/policy claim keys. | source-verified |
| Indemnity on unplanted acres (≤5%) | Fraud only when `insuredAcres > plantedAcres * 1.05`, but `indemnityCentsFromPolicy` multiplies by `policy.insuredAcres`. At 1.049× the farm is paid on unplanted acres. → **CI-A**. | source-verified |
| Planted-acre double count | Both `insuranceSettlementNight` and `indemnityCentsFromPolicy` add `harvestLog` acres and current `field.cropStand` acres for the same crop/year; a partially harvested surviving stand is counted twice, lowering actual bu/acre and raising the shortfall. → **CI-B**. | source-verified |
| Duplicate settlement guarded | `settledYear === clock.yearIndex` short-circuit; prevented planting uses `preventedPlantingPaidKey`/claim keys; appeal uses `INSURANCE_APPEAL_GRANTED` notice check. | source-verified |

## Open items

- **CI-A (Low)**, **CI-B (Low)** — see `findings-and-fixes.md` for exact fixes and regression scenarios.
