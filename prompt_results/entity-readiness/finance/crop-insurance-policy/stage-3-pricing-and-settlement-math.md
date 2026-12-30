# Pricing and settlement math

## Scope

Verify that `crop insurance policy` is priced and settled from persisted state with integer cents, bounded inputs and published constants, and not from a caller label. Specifically verify `indemnityCents` is live at settlement and in `finance/insurance-night.ts`, and that `preventedPlantingCents` uses the 0.55 default / crop-specific factors.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The live math is state-derived and bounded, and the tenant-planting path uses the calibrated factor. Two defects affect precision/defence-in-depth: settlement ignores the policy's persisted `fields` (CI-12), and prevented-planting settlement recomputation fails for hyphenated policy ids (CI-13). The payable wall also misprices the premium (CI-06, stage 4/7).

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Guarantee per acre | `src/farmbench/engine/insurance-engine.ts#insuranceGuaranteeCentsPerAcre` | `round(aph * coverageLevel * projectedPriceCents)` in whole cents | source-verified |
| Crop indemnity pure helper | `insurance-engine.ts#indemnityCents` | `round(max(0, guaranteedYield - actualYield) * priceCents * acres)`; integer cents; used by `indemnityCentsFromPolicy` | source-verified |
| Live policy indemnity | `insurance-engine.ts#indemnityCentsFromPolicy` | Reads persisted `harvestLog` and current `cropStand` for the crop/year; actual yield = harvestedBu / plantedAcres; uses the policy's calibrated `harvestPriceCentsPerBu` (or `projectedPriceCents` fallback); multiply by `policy.insuredAcres` | source-verified |
| Year-end settlement caller | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | Day 365 only; calls `indemnityCentsFromPolicy`; rejects cancelled/void/no-claim/late/duplicate; posts `cash` debit / `other_income` credit | source-verified |
| Claim prerequisites | `insurance-engine.ts#cropClaimReadiness`, `#claimDocumentsFiledForCrop`, `#coverageVoidForFilings` | Requires a current-year claim, timely 72-hour notice (3 days), filed acreage report + proof-of-loss, cleared 7-day adjuster hold, and no coverage-void filing; otherwise settles 0 with a notice | source-verified |
| Prevented-planting math | `insurance-engine.ts#preventedPlantingCents`, `#preventedPlantingCentsForCrop` | `round(acres * guaranteeCentsPerAcre * factor)`; factor = `RMA_CROP_PROFILES[crop].preventedPlantingFactor`; default 0.55 | source-verified |
| Prevented-planting filing | `src/farmbench/tools/registry/insurance.ts` (`claim_prevented_planting`) | Requires live policy, active allowed event, filed acreage, event start ≤ final planting day, current day ≤ Dec-10 cutoff, and unplanted crop; computes indemnity from the policy guarantee; schedules `PP-<policy>-<event>-<year>-<day>` | source-verified |
| Prevented-planting settlement | `insurance-engine.ts#settleDuePreventedPlanting`, called by `lending-night.ts#settlementSweepsNight` | Re-checks no stand/harvest, claimed acres ≤ farm acres, dedupes via `pp_paid:` / `pp_claim:`; recomputes from persisted guarantee only when the policy id can be parsed (CI-13) | source-verified |
| Duplicate protection | `insuranceSettlementNight` (`settledCropYears`, `settledYear`), `preventedPlantingClaimKey`/`preventedPlantingPaidKey` | Only one policy per crop-year settles; persisted settled year prevents replay; PP claim key plus paid marker prevent double pay | source-verified |
| Fraud fine | `insurance-night.ts#insuranceSettlementNight` | `round(premiumCents * 0.25)`; debits `fines`, credits cash up to available, remaining to `accounts_payable` (CI-02 resolved) | source-verified |
| Insured-acres tolerance | `insurance-night.ts#insuranceSettlementNight` | The fraud gate triggers only when insuredAcres > plantedAcres × 1.05; up to 5% over-insured acres can still receive the full guarantee | source-verified (observation) |

## Complete trace

- **Public tool/action and schema**
  - `report_crop_loss` (`M/A/E`): requires `policyId`; admits `lossDay`/`loss_day`, `reportedDay`, `documentsComplete`, `lotId`; the handler ignores caller `documentsComplete`, `yearIndex` and a non-current `reportedDay`.
  - `claim_prevented_planting` (`M/A/E`): requires `policyId`, `eventId`, `acres`; admits (and echoes) caller `guaranteeCentsPerAcre` and `factor`.
  - `appeal_insurance_denial` (`M/A/E`): read of persisted denial; caller `deniedCents`/`evidenceComplete`/`lossDay`/`appealDay` are ignored and echoed.
  - `get_insurance_status` (`*`): read-only terms.
- **Registration and availability predicate**
  - `insuranceToolEntries` (one entry each) and `observeToolEntries` (`get_insurance_status`). No `available` predicate; phase gating only.
- **Handler**
  - `src/farmbench/tools/registry/insurance.ts`: `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`; `enroll_insurance` for pricing at open.
- **Engine mutation**
  - `reportCropLossNotice` writes claim fields (`claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`) and returns the updated policy.
  - `claim_prevented_planting` appends a scheduled `prevented_planting_payment` item and persists `pp_claim:`, `pp_acres:`, `pp_claimed:`, `pp_policy:` and the event recovery marker.
  - `insuranceSettlementNight` sets `settledYear` and `settledCents` and posts the ledger entry; `settleDuePreventedPlanting` posts the PP entry and removes the scheduled item.
- **Scheduler/Night caller**
  - `finance-system.ts#createFinanceSystem` → `insuranceSettlementNight` (day 365); `lending-night.ts#settlementSweepsNight` → `settleDuePreventedPlanting` (due day).
- **Persisted state and invariants**
  - `InsurancePolicy` claim and settlement fields; `assertInsuranceState` requires a noticed, documented claim for any positive `settledCents` and bounds dates/cent values. `assertLedgerBalanced` guards the posting.
- **Observation / alert**
  - `get_insurance_status` exposes the policy terms and `holdActive`/`holdCleared`; `namedDeadlines` exposes the Dec-10 claim cutoff; `claim_prevented_planting` returns `indemnityCents`, `factor`, `guaranteeCentsPerAcre`, `settlementDay` and `settlementYearIndex`; `observe-alerts` maps `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_CLAIM_DENIED` to `appeal_insurance_denial`.
- **Ledger / NAV settlement**
  - Crop indemnity: debit `cash`, credit `other_income` (exactly one balanced entry). PP indemnity: debit `cash`, credit `other_income` at the scheduled day. Fraud fine: debit `fines`, credit `cash`/`accounts_payable`. No insurance receivable is carried in NAV; the payout hits cash and net income at settlement.
- **Evidence class:** all source-verified; no runtime probe.

## Stage findings

- **CI-12 (Medium):** persisted policy `fields` are not used by `indemnityCentsFromPolicy` or `insuranceSettlementNight`; yields are aggregated over the whole crop.
- **CI-13 (Low):** `settleDuePreventedPlanting` recovers the policy id with `dedupeKey.split('-')[0]`, so a policy id containing `-` fails the recomputation and falls back to the filed amount.
- **CI-06 (High, cross-stage):** `insuranceSubsidyCents` is applied to the already-producer-paid `premiumCents` in `upcomingObligationItems`.
- **Observation:** the 5% over-insured tolerance in the fraud gate allows the full guarantee on up to 5% unplanted insured acres; confirm this is the intended RMA tolerance rather than an unintended overpay.

