# Verification - unsellable output disposal and liability

## Method and evidence base

- Design docs (committed-artifact): `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/compliance-trade.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/state-seams.md`, `lat.md/provenance-integrity.md`, `README.md`, `CHANGELOG.md`.
- Source read directly (source-verified): `src/farmbench/engine/food-safety.ts`, `livestock-sale-gate.ts`, `waste-system.ts`, `predation.ts`, `community.ts`, `state/community-state.ts`, `state/invariants-community.ts`, `state/invariants-waste.ts`, `livestock-processing.ts`, `livestock-value.ts`, `non-crop-insurance.ts`, `insurance-engine.ts`, `finance/obligations-night.ts`, `finance/lending-night.ts`, `finance/insurance-night.ts`, `finance/lifecycle-night.ts`, `finance-system.ts`, `ledger.ts`, `scoring.ts`, `markets.ts`, `market-system.ts`, `market-sale-paths.ts`, `dairy-operations.ts`, `water-rights.ts`, `value-added-processing.ts`, `livestock-husbandry.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `labor-system.ts`, `tools/registry.ts`, `tools/registry/operations.ts`, `tools/registry/predation.ts`, `tools/registry/community.ts`, `tools/registry/insurance.ts`, `tools/registry/markets.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/market-channels.ts`, `tools/registry/species-husbandry.ts`, `tools/registry/value-added-processing.ts`, `tools/registry/w3-read-tools.ts`, `tools/registry/manure.ts`, `tools/livestock/registry-livestock-sales.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/facade.ts`, `persistence/snapshot-storage.ts`.
- Historical (leads only): the prior `prompt_results/consequences/cross-system/08-unsellable-output-disposal-and-liability/` report.

## Authorized probe evidence

**None.** No probe was authorized. The probe hooks exist (`src/farmbench/engine/authorized-probe.ts#PROBE_DIGEST_VERSION`, `#assertProbeAuthorized`) but `assertProbeAuthorized` was never invoked and no fixed-seed public-dispatcher call was made. There are no probe calls, digests or per-tick hashes to record. `lat.md/finance.md` likewise records that no probe has been run.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | `advanceWasteNightTick` has a live Night caller | Pass: `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | source-verified |
| V2 | Spill remainder accrues across Nights after the cap | Pass: `funds[wasteLiabilityPostedKey]` is read and written back | source-verified |
| V3 | Spill per-tick posting is once-keyed and integer cents | Pass: `wasteLiabilityStamp`, `wasteChargeOnceKey`, `postLedgerEntry` | source-verified |
| V4 | Pollution-rider cover is consumed | **Fail**: `pollutionLiabilityCents` subtracts the full cap every call with no used counter | source-verified; F-08-02 |
| V5 | Waste inspection applies its standing hit | **Fail**: `outcome.standingHit` appears only in the notice message | source-verified; F-08-03 |
| V6 | Notice-to-comply fine is reachable | **Fail**: no producer of a `NOTICE_TO_COMPLY` notice | source-verified; F-08-04 |
| V7 | Waste charges use the explicit-payable model | **Fail**: `chargeWasteDuty` and spill accrual use `postLedgerEntry`, not `payOrAccrue` | source-verified; F-08-05 |
| V8 | Donation/neighbour sale consume herd withdrawal | **Fail**: no `withdrawalActive` is passed | source-verified; F-08-01 |
| V9 | Shared refusal recovery pointer resolves | **Fail**: `sample_lot` cannot clear grade/hold/quarantine | source-verified; F-08-06 |
| V10 | `collect_waste` posts once per collection | **Fail**: no once key, no same-day guard | source-verified; F-08-07 |
| V11 | `enableDisposalCompounding` gates compounding | **Fail**: flag is never read | source-verified; F-08-08 |
| V12 | Waste dead-stock deadline uses herd severity | **Fail**: fixed `0.5` | source-verified; F-08-09 |
| V13 | Condemned animal refused before cash/head removal at every animal outlet | Pass: `livestockSaleGate` is called by `send_to_processing`, `cull_livestock`, `process_livestock`, `manage_livestock sell`, auction/processor depth, and product sales | source-verified |
| V14 | `removeHeadAndValue` cannot mint or destroy value | Pass: proportional write-down, zero at zero head, `valueRemoved + remaining === startingValue` | source-verified |
| V15 | Processor capacity refuses before head removal | Pass: `processorSlotLedgerKey`, `withProcessorSlotBooking`, `processorCapacityGate` | source-verified |
| V16 | Donation id is engine-derived and replay-safe | Pass: `donation-<year>-<day>-<neighbour>-<sourceId>` and `DUPLICATE_DONATION` | source-verified |
| V17 | Food-bank reset preserves history | Pass: `resetFoodBankIntake` keeps `donations` and `donationStandingPoints` | source-verified |
| V18 | Donation standing is NAV-neutral | Pass: `environmentalQualityBreakdown` subtracts donated points | source-verified |
| V19 | Insurance payout capped at policy limit and coinsurance | Pass: `claimPayoutCents`, `deductiblePayoutCents`, `coinsurancePenaltyFactor` | source-verified |
| V20 | Prevented planting pays once per policy/event/year and re-checks planted acres | Pass: `preventedPlantingPaidKey`, `preventedPlantingClaimKey`, `preventedPlantingAcresBlock` | source-verified |
| V21 | Non-crop claim requires evidence, notice, active policy and a settled key | Pass: `resolveNonCropLoss`, `nonCropObservedLoss`, `claimNoticeMet`, `nonCropSettledClaimKey` | source-verified |
| V22 | Ledger postings are balanced and once keys unique | Pass: `postLedgerEntry`, `assertLedgerBalanced` | source-verified |
| V23 | Uncovered obligations are year-keyed and post once | Pass: `postUncoveredObligation`, `uncoveredObligationOnceKey` | source-verified |
| V24 | Bankruptcy has one authority | Pass: `bankruptcyReason` read by dispatcher, snapshots and scoring | source-verified |
| V25 | State hashing is canonical and snapshots dedupe | Pass: `stateHash = canonicalHash(state)`, `writeSnapshotImpl` reuses `(runId, tick, hash)` | source-verified |
| V26 | Waste/food-bank/insurance seams are invariant-validated | Pass: `assertWasteState`, `assertFoodBankIntake`, `assertInsuranceState` reached from `assertStateInvariants` | source-verified |
| V27 | Egg contamination has a lawful cure | Pass: `disposeContaminatedEggs` (2_500c, once key), exposed by `dispose_contaminated_eggs` | source-verified |
| V28 | Expired finished goods have a lawful cure | Pass: `disposeExpiredFinishedGood` (2_500c + book value, once key) | source-verified |

## Replay and year-boundary assertions

1. **Duplicate disposal.** `disposeRefusedLot` keys on `refused-lot-disposal:<lotId>` and removes the lot, so a second call returns `NO_SUCH_LOT`; `disposeContaminatedEggs` keys on `contaminated-egg-disposal:<lotId>`; `disposeExpiredFinishedGood` keys on `value-added-expired-disposal:<lotId>` and returns `PRECONDITION_FAILED` on replay. **Source-verified.**
2. **Duplicate fine/indemnity.** Movement-evasion fine: `settlement:livestock-evasion-fine:<movementId>` plus the persisted map, with journal healing. Prevented planting: `pp_paid:<dedupe>` and `pp_claim:<policy>:<event>:<year>`. Non-crop: `noncrop_settled:<policy>:<reference>:<year>`. Uncovered obligation: `settlement:uncovered:<source>:<year>`. **Source-verified.**
3. **Spill remainder across rollover.** `wasteLiabilityPostedKey(spillId)` is not year-scoped, so day 366 continues from the day-365 posted total instead of restarting. **Source-verified.**
4. **No silent clearing at rollover.** `advancePhase` changes only the clock; no field, hold, herd, waste, claim or standing field is cleared on the year boundary; `resetFoodBankIntake` changes only the daily capacity and reset stamp. **Source-verified.**
5. **New-year lawful obligations.** Year-scoped keys let year 2 post its own notice fine, prevented-planting claim, non-crop claim and uncovered obligation without colliding with year 1. **Source-verified.**
6. **Replay of one Night.** Per-tick stamps plus ledger once keys make a repeated Night pass a no-op for the same tick; a next tick accrues a new amount. **Source-verified.**
7. **Snapshot round-trip.** Canonical serialization plus stored `state_hash`; `parsePersistedState` re-validates and rejects a mismatch. **Source-verified** (not executed).

## Not verified / limitations

- No runtime replay, no fixed-seed dispatcher probe, no second-season execution, no provider run, no tests, lint, typecheck or `lat check`. Every settlement statement above is source-derived.
- The exact numeric outcomes (NAV cents, cash after a spill, seeded inspection samples) cannot be stated without a run; the audit states the formulas and bounds instead.
- The ruleset/livestock-detail documentation conflict (`standard`/`herd` in the audit-prompt defaults vs the fixed `realism_v1`/`individual` recorded in `lat.md/livestock.md`) is not resolvable without runtime, which is not authorized.
- Historical prior findings were used only to build the "Resolved since prior audit" list; the resolution of prior F-08-01 and the persistence of prior F-08-02 were re-derived from current source, not from the prior report.
