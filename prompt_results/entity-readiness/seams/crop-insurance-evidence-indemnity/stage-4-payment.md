# Stage 4 — Payment

## Scope

`indemnityCents` / `indemnityCentsFromPolicy` must derive one amount from APH, coverage and harvest price, and `insuranceSettlementNight` must post it once on the day-365 due date, producing a durable ledger/NAV effect.

## Evidence matrix

| Gate | Public tool / handler | Mutation | Night caller | Observation | Ledger effect | Source symbol (current tree) | Class |
|---|---|---|---|---|---|---|---|
| Exposed | No direct payment tool (settlement is Night-only); read side `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1263`) and `get_notifications`/notices | — | `insuranceSettlementNight` order 7 of the Night finance composer (`src/farmbench/engine/finance-system.ts:162`) | status shows `settledYear` / `settledCents` | — | `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:180`) | source-verified |
| Reachable | Qualifications are state-derived: `policy.settledYear !== yearIndex`, `coverageYearIndex === yearIndex`, planted acres > 0, `insuredAcres <= plantedAcres * 1.05`, not cancelled, first policy for the crop-year | computed yield: `plantedAcres` from `harvestLog` + current-year `cropStand`; `harvestedBu` from `harvestLog`; `actualBuPerAcre = harvestedBu / plantedAcres`; unit price `harvestPriceCentsPerBu ?? rmaHarvestPriceCentsPerBu(crop) ?? projectedPriceCents` | `insuranceSettlementNight` | `INSURANCE_FRAUD` for zero-planted or over-insured; `INSURANCE_CROP_YEAR_ONCE` for duplicate policy | no posting on refusal | `indemnityCentsFromPolicy` (`src/farmbench/engine/insurance-engine.ts:376`), `indemnityCents` (`:366`), `insuranceGuaranteeCentsPerAcre` (`:357`) | source-verified |
| Executed | `insuranceSettlementNight` computes `indemnity := indemnityCentsFromPolicy(next, policy)` (line 353), then evaluates coverage void, `cropClaimReadiness` and the shared disaster recovery cap | stamps `settledYear: clock.yearIndex`, `settledCents: payableIndemnity` | same | `INSURANCE_COVERAGE_VOID`, `INSURANCE_CLAIM_BLOCKED` (with reason), `INSURANCE_CLAIM_DENIED` guidance | once per policy-year | `insuranceSettlementNight` | source-verified |
| Effective | `indemnityCentsFromPolicy` reads only persisted policy terms and harvest state (`policy.aph * policy.coverageLevel`, `policy.insuredAcres`, harvest price from policy/profile) — CIE-03 remains resolved | `applyEffects({type:'post'})` runs invariant checks | — | — | debit `cash`, credit `other_income` by `payableIndemnity` | `indemnityCentsFromPolicy`, `applyEffects` (`src/farmbench/engine/effects.ts:108`) | source-verified |
| Settled / durable | `settledYear` + `settledCents` persist on the policy; next-season settlement skips a policy whose `coverageYearIndex` is not the current year unless renewed | `assertInsuranceState` enforces paid ⇒ covered claim | — | policy record survives to later years (renew sets a new `coverageYearIndex`, leaving `settledYear` as the prior year) | NAV: `computeNav` includes `state.finance.cashCents` (`src/farmbench/engine/scoring.ts:1141`, `collectRawSums` line ~985) | `computeNav`, `assertInsuranceState` (`src/farmbench/engine/state/invariants-insurance.ts:8`) | source-verified |
| Repeatable | re-running day 365 is a no-op (`settledYear === clock.yearIndex`); a second same-crop policy is consumed with `INSURANCE_CROP_YEAR_ONCE` | — | — | notice | none | `insuranceSettlementNight` (`settledCropYears` set) | source-verified |
| Severity inputs | weather/hazard events feed yield through `compoundLossFactor` (`src/farmbench/engine/events.ts:1428`) and the recovery readout through `activeHazardCount` (`:1397`) | — | — | `disaster-recovery-view` exposes `compoundActiveHazards` | — | `compoundLossFactor`, `activeHazardCount` | source-verified |

## Trace

`insuranceSettlementNight` runs only when `clock.day === 365` (in `createFinanceSystem`, `finance-system.ts:162`). It derives the indemnity from persisted policy terms (`APH × coverageLevel × harvest price × insuredAcres`), then gates it through: planted-acres fraud, cancellation, one-policy-per-crop-year, coverage void, `cropClaimReadiness` (with freshly derived document evidence) and the shared disaster-recovery cap. A ready claim posts one ledger entry (`cash` debit / `other_income` credit), stamps `settledYear`/`settledCents`, and is therefore durable through the year boundary and reflected in `computeNav` via `finance.cashCents`.

## Verdict

**Fully functional (source-verified).** One indemnity is derived from persisted policy terms and posted once on day 365; CIE-03 remains resolved.

## Findings

None specific to the crop-loss payment math. The prevented-planting payout shares the ledger path but is settled by a separate Night sweep that skips the coverage-void/status gate (CIE-05) and can be paired with a crop indemnity on zoned fields (CIE-04).
