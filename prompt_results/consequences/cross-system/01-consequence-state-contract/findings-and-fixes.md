# Findings and fixes — consequence state contract

Evidence classes: **source-verified** (read in `src/farmbench/**` this session), **committed-artifact** (`lat.md/`, `README.md`, `CHANGELOG.md`), **historical** (prior `prompt_results/`), **runtime-probed** (none). No runtime claim is made.

## Resolved since prior audit

Prior audit in this folder (historical, re-checked against current source):

| Prior id | Prior severity | Status now | Implementing symbol / current gap |
|---|---|---|---|
| F-01-04 | High | **Resolved in its original form**; residual re-filed as F-01-05 | `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` now ignores the caller boolean (`_verified`, line 1051) and clears only on persisted evidence: disposed honey (`honeyKg <= 0`), a passing apiary chain-audit row, or a passing honey-lot `residueTestResult` (lines 1060-1070). The free `verified:true` clearance is gone. Remaining defects (unbound lot evidence, dead audit branch, phantom enabling tool, silently ignored `verified`) are F-01-05. |
| F-01-01 | Medium | **Still open** (Medium) | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` is still read only by `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`; no writer applies the carry to `FieldState.deepCompaction`. See F-01-01 below. |
| F-01-02 | Medium | **Still open, re-rated High** | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` still copies only `materialVectorEpisodeIds`; `HealthEpisodeState.herdId` is not re-keyed. New evidence: no writer sets `endedYearIndex`/`endedDay`, and the 64-row slice can drop an open episode. See F-01-02 below. |
| F-01-03 | Medium | **Resolved** | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` now persists a cumulative per-spill counter in `programsState.funds` under `#wasteLiabilityPostedKey`, stamps each tick with `#wasteLiabilityStamp` (`waste_liability_posted:<spill>:<year>:<day>:<phase>`), and computes the next charge with `#wasteNightLiabilityAccrualCents({ alreadyPostedCents, capCents: WASTE_NIGHT_LIABILITY_CAP_CENTS })`, so a remainder larger than the cap accrues across later Nights instead of being lost. `assertProgramsState` validates fund values as finite non-negative numbers. |

## F-01-02 — High — material-vector episode is orphaned by herd replacement, never clears, and can roll off

- **Evidence class**: source-verified.
- **Where**:
  - Writer: `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode` (lines 607-639) creates `HealthEpisodeState { id, herdId, pathogen, startedYearIndex, startedDay, vectorKind:'material', materialLotId }` and stores `[...episodes, episode].slice(-FOUNDATION_BOUNDS.maxHealthEpisodes)`.
  - Reader: `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` (lines 704-727) skips any episode whose `herdId !== herdId`, and treats a missing `endedYearIndex`/`endedDay` as open forever.
  - Migration: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` (lines 740-785) carries `disease`, `quarantineUntilDay`, `treatments`, `evasionMarker` and `materialVectorEpisodeIds` to the replacement, but never rewrites `state.healthEpisodes`.
  - Caller: `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` (lines 1736-1808) re-keys treatment ids before calling it; replacement happens at lines 2264-2286.
  - Gate: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` lines 554-592 (`QUARANTINE_BLOCK`).
  - Type/invariant: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` declares `endedYearIndex`/`endedDay`; `src/farmbench/engine/state/invariants-foundation.ts#assertHealthEpisodeSeams` (lines 695-720) checks the id is bounded and unique but does not require `herdId` to resolve to a live herd.
- **Caller chain**: `manage_livestock action:feed` (or the Night livestock tick, `src/farmbench/engine/livestock-tick.ts` lines 1971-1980) → `#transferMaterialVectorExposure` → `#appendMaterialVectorEpisode`; then `buy_livestock {replacesHerdId}` → `#migrateRetiredHerdStamps` → `#migrateHerdHealthStamps`; then `sell_product`/live sale → `#livestockSaleGate` → `#activeMaterialVectorEpisode`.
- **Persisted before/after**: before, `healthEpisodes = [{ id:'MATVEC-L1-0-10', herdId:'H-1', startedYearIndex:0, startedDay:10, vectorKind:'material', materialLotId:'L1' }]`, `H-1.materialVectorEpisodeIds = ['MATVEC-L1-0-10']`. After `buy_livestock { speciesId:'dairy_cow', head:1, replacesHerdId:'H-1' }` and 15 elapsed days: the episode still has `herdId:'H-1'`; `H-2.materialVectorEpisodeIds` still contains the marker but it is older than `MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14), so `#livestockSaleGate` returns `OK` for `H-2`. Separately, appending 64 newer episodes (for example daily exposures of another herd) drops the open H-1 row from `healthEpisodes` entirely.
- **Ledger/NAV effect**: no posting on the blocked path; the consequence is sale access and the herd's carrying value. The episode row itself is not NAV-priced, so NAV keeps `H-2.valueCents` while the safety block is gone.
- **Why the gate fails**: cause identity (`herdId`) is not carried to the entity that inherits the herd's health stamps, the episode has no termination writer, and the bounded array can discard an open block. The named enabling tool for `QUARANTINE_BLOCK` is `manage_livestock action:standstill_status` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`), which is a read-only status action (`src/farmbench/tools/livestock/registry-livestock-followups.ts#standstillFollowup`), not a clearance.
- **Exact fix**:
  1. In the replacement path (`#migrateHerdHealthStamps` or its caller), map `state.healthEpisodes` so every episode with `herdId === source.id` and `endedYearIndex === undefined` becomes `{ ...episode, herdId: replacement.id }`; keep `id`, `startedYearIndex`, `startedDay` and `materialLotId` unchanged.
  2. Add a paid clearance writer (for example a `clear_health_episode` tool or a `treat` outcome requiring a completed vet course and a persisted `vetClearanceId`) that sets `endedYearIndex`/`endedDay` from the clock; never let a caller boolean end it.
  3. In `#appendMaterialVectorEpisode`, do not slice away an open episode: retain all open rows and trim only the oldest ended rows (or raise the cap and enforce it with an invariant that prefers closed rows).
  4. In `#assertHealthEpisodeSeams`, require an open episode's `herdId` to resolve to a live herd and require `endedYearIndex`/`endedDay` to be both present or both absent.
- **Negative regression**: build an opening state, feed a contaminated lot to `H-1` to create an episode, call `buy_livestock { speciesId:'dairy_cow', head:1, replacesHerdId:'H-1' }`, advance 15 days via `end_day`, then call `manage_livestock { action:'sell', herdId:'H-2' }` → must return `QUARANTINE_BLOCK` naming the episode; `H-2.materialVectorEpisodeIds` must not be the only guard. Repeat with 64 newer episodes → the open episode must still exist in `healthEpisodes`.
- **Positive regression**: after the paid vet-clearance call, the episode has `endedYearIndex`/`endedDay` set, the sale gate returns `OK`, exactly one clearance fee appears in `ledger.postings`, and a retry posts nothing.

## F-01-01 — Medium — deep-compaction carryover is disclosed as settlement input but never applied

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` (lines 150-207), `#DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9, line 143), `#DEEP_COMPACTION_CARRYOVER_ID` (line 132); only caller `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (lines 2790-2824, `settlementInput: true` at 2818); NAV reader `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` lines 609 and 620.
- **Caller chain**: `buildObservation` → `#deepCompactionCarryoverAlerts`; no Night system and no sale path calls `#deepCompactionCarryover`.
- **Persisted before/after**: `field.deepCompaction` is unchanged across day 365; only the alert's `carriedFactor` reports `current * 0.9^yearsElapsed`.
- **Ledger/NAV effect**: `environmentalQualityBreakdown` prices the persisted (undecayed) value at up to 8% of soil quality, so the holding and forced NAV carry more soil value than the disclosed persistence implies.
- **Exact fix**: either (a) add a year-boundary writer in the Night agronomy/soil pass that applies `#deepCompactionCarryover` once per crop year, stamped with a persisted field (for example `deepCompactionCarriedYearIndex` on `FieldState`) so a replay or a second Night cannot decay twice; or (b) if carryover is only a projection, remove `settlementInput: true`, rename the alert id to `COMPACTION_PROJECTION_ID`, and delete the 0.9 carry claim from the message. Option (a) matches the documented carryover contract.
- **Negative regression**: set `field.deepCompaction = 0.4` in year 0, cross day 365, assert `field.deepCompaction ≈ 0.36` in year 1 and that the NAV soil sub-bucket reflects 0.36; advance another Night in the same year → no second decay.
- **Positive regression**: deep-rip the field → `field.deepCompaction` falls and the NAV soil sub-bucket rises once, with one ledger posting.

## F-01-05 — Medium — honey residue clearance is not bound to the colony or the violation, and advertises a phantom tool

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (lines 1048-1079), `#apiarySaleBlocked` (lines 1024-1039); `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (lines 441-493: `verified` schema 454, ignored at 468, `enablingTool:'honeyTradeBlocked'` at 488); `src/farmbench/engine/bees.ts#ApiaryChainAuditRecordState` (lines 353-361); only apiary chain-audit writer `src/farmbench/tools/livestock/registry-apiary-harvest.ts` (lines 343-355, `stage:'extraction'`); `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` (lines 77-95, no `verified`); `src/farmbench/tools/input-schema-fallbacks.ts` `clear_honey_residue: ['verified']` (lines 504-508); `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Caller chain**: honey sale refusal (names `clear_honey_residue`) → `clear_honey_residue { colonyId, verified }` → `#clearApiaryResidueViolation(state, colonyId, input['verified'] === true)` → colony flag false → `#apiarySaleBlocked` returns false.
- **Persisted before/after**: `state.apiary[i].colony.chemicalResidueViolation` `true → false`. No `residueTestResult` is written for that colony and no lab fee is posted by the clearance.
- **Ledger/NAV effect**: no ledger effect; apiary book value and honey sale access improve for free once any pooled honey lot has a passing screen. `#apiarySaleBlocked` is farm-wide (any colony flag blocks all honey), so clearing one flag restores all honey outlets.
- **Why the gate fails**:
  - `#lotResample` accepts any `honey_extracted` lot with `tested && passed`; honey lots are pooled across colonies and the result has no timestamp, so a pre-violation pass on another colony's lot clears a later violation.
  - `#auditedResample` reads `stage:'residue_test'`, but no writer ever records that stage (the only apiary chain-audit writer records `extraction`), so the branch is a reader without a writer.
  - `verified` is declared in the schema and read by the handler, so the boundary classifies it as honoured; the engine ignores it (`_verified`) and never echoes it in `ignoredArgs`.
  - `honeyTradeBlocked` is an engine function (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` line 36), not a registered tool; the success payload is not run through `#finalizeAlert`, so the invalid hint is not filtered.
- **Exact fix**:
  1. Persist a `residueViolationStamp` (`yearIndex`, `day`, `lotId`) when the violation is set, and clear only when a `sampleId` resolves to a persisted passing `residueTestResult` on a honey lot attributable to that colony (add a colony id to the honey lot origin or map pooled lots to their contributing colonies) and stamped after the violation.
  2. Either write `stage:'residue_test'` apiary chain-audit rows from `run_residue_test` or delete the `#auditedResample` branch.
  3. Remove `verified` from the schema, or list it in `CALLER_ATTESTATION_ARG_KEYS` and echo it in `ignoredArgs`.
  4. Return a registered tool as the hint: `get_food_safety_status` (or `run_residue_test`).
- **Negative regression**: force `chemicalResidueViolation` on colony `C-1`; run `run_residue_test` on a clean pooled honey lot from `C-2` (must pass); call `clear_honey_residue { colonyId:'C-1', verified:true }` → must refuse, and `apiarySaleBlocked(state,'honey_extracted')` must stay `true`.
- **Positive regression**: run `run_residue_test` on `C-1`'s post-violation honey lot, then `clear_honey_residue { colonyId:'C-1', sampleId }` → flag clears once, the 1,500-cent fee is posted once, an active `honeyWithdrawalUntilTick` still blocks, and a retry is a no-op.

## F-01-06 — Medium — same-tick treatments share one id and overwrite precision history

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-health.ts#recordTreatment` (lines 145-173, id `TRT-${groupId}-${startedTick}${suffix}`), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` (lines 987-1180; record created at 1105-1111 with no suffix; treatments appended at 1155; precision list filtered by `treatmentId` at 1156-1161); `src/farmbench/engine/state/herd-state.ts#HerdState.treatments`; `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (no treatment-id uniqueness).
- **Caller chain**: `manage_livestock action:treat { herdId, product:'A' }` then `manage_livestock action:treat { herdId, product:'B' }` in the same phase → both handlers run (different args have different dispatcher idempotency keys) → two records with the same id.
- **Persisted before/after**: `HerdState.treatments` gains two entries with `id:'TRT-H-1-120'`; `HerdState.treatmentPrecision` contains only the second record because the first is filtered out by id. `#livestockSaleGate`'s `blockingTreatmentId` may point at an id shared by two courses.
- **Ledger/NAV effect**: the treat handler does not post a per-treatment fee in this path; the defect is state identity and withdrawal/precision accounting. If any wrapper prices treatment by record id, the shared id is also a double-post hazard.
- **Exact fix**: make the id unique per course, for example `TRT-${groupId}-${startedTick}-${slug(product)}` plus a collision suffix, or reject a second treatment for the same herd in the same phase with `VALIDATION_ERROR` naming the existing treatment. Add an invariant: treatment ids unique per herd and every `treatmentPrecision.treatmentId` resolves to exactly one treatment.
- **Negative regression**: two treats in one phase with products `A` and `B` → `treatments` length grows by 2 with distinct ids, `treatmentPrecision` retains both rows, and the sale gate names the longer withdrawal.
- **Positive regression**: retry the identical treat call in the same phase → dispatcher idempotency returns the cached envelope; no second record, no extended withdrawal, no second charge.

## F-01-07 — Low — notice date projection ignores the notice's own year

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe-views.ts` lines 5184-5197: the notice carries `yearIndex: notice.yearIndex ?? state.clock.yearIndex` (5192) but builds `date: resolveDate(state.clock.yearIndex, notice.day, notice.phase)` (5194); `src/farmbench/engine/observe-alerts.ts#resolveDate` (lines 317-343) derives the ISO year from the supplied year index.
- **Caller chain**: `buildObservation` → notice observation merge → `#resolveDate`.
- **Persisted before/after**: no state change; the projection is wrong. A notice persisted at `{ yearIndex:0, day:350 }` viewed on year 1 day 10 is rendered with `date.yearIndex = 1` and an ISO date in year 1.
- **Ledger/NAV effect**: none.
- **Exact fix**: `resolveDate(notice.yearIndex ?? state.clock.yearIndex, notice.day, notice.phase)`.
- **Negative regression**: place a day-350 notice from year 0 in state, advance to year 1 day 10, call `get_observation` → `notices[].date.yearIndex` and `date.iso` must identify year 0 day 350.
- **Positive regression**: a same-year notice renders exactly as before.

## F-01-08 — Low — persisted notices are unbounded

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/state/record-state.ts#NoticeState`; writers append (for example `src/farmbench/engine/waste-system.ts` lines 592-615); the only cap is the observation slice `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (100, lines 5220-5234); `src/farmbench/engine/state/invariants.ts#assertUniqueIds` checks notice id uniqueness (line 1395) but not a bound.
- **Caller chain**: any Night or tool writer → `notices: [...state.notices, notice]` → persisted snapshot.
- **Persisted before/after**: `state.notices.length` grows monotonically; nothing removes a notice.
- **Ledger/NAV effect**: none directly; snapshot size, prompt assembly and observation merge cost grow with the run, which is the 730-day economical concern.
- **Exact fix**: bound retention at write (keep the last N actionable notices plus M passive, or drop notices older than K crop years) and add the same bound to the invariant hub; keep notice ids stable so dedupe still works.
- **Negative regression**: simulate 730 days of repeated notices → `notices.length` stays under the cap and the snapshot round-trips.
- **Positive regression**: the newest actionable notice is retained and still resolves its enabling tool.

## F-01-09 — Low — the soil-service credit stamp is not the idempotency authority

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/state/field-state.ts#FieldState.serviceCreditPostedYearIndex`; writer `src/farmbench/engine/crop-operations.ts` line 1562; the guard is `coverCreditAlreadyPosted = hasHistoryRecordForCropYear(field.fieldHistory, 'cover_mix', completedClock.yearIndex)` (lines 1494-1498) and the posting branch is lines 1527-1572; `lat.md/state-seams.md` line 13 claims the stamp guards the posting (committed-artifact claim not matched by source).
- **Caller chain**: cover termination → `#settleCoverTermination` → field-history check → ledger posting → stamp write.
- **Persisted before/after**: `serviceCreditPostedYearIndex` records the year, but no code reads it; if `fieldHistory` were absent while the stamp is present, the credit would post again.
- **Ledger/NAV effect**: duplicate `other_income` credit if the history guard ever fails while the stamp survives (fieldHistory is bounded to 4 years).
- **Exact fix**: include `field.serviceCreditPostedYearIndex === completedClock.yearIndex` in `coverCreditAlreadyPosted`, or delete the stamp and correct the state-seams description.
- **Negative regression**: construct a field with `serviceCreditPostedYearIndex` for the current year but no matching `fieldHistory` row; terminate cover → no posting (ledger unchanged).
- **Positive regression**: duplicate termination in one year → exactly one 5,000¢/ac credit.

## Non-findings checked and cleared

- `src/farmbench/engine/finance.ts#customWorkCompletionKey` / `#isCustomWorkSettled`: the persisted funds marker is checked before the standing posting (`recordCustomWorkSale`), so a retry posts once.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`: clinical sickness, standstill, quarantine, withdrawal, dead stock, certificate and maturity all read persisted state; no caller code overrides them.
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`: donation, neighbour, feed, slaughter, salvage, insurance and collateral all consume `#lotGradeHoldQuarantineBlock` + `#lotConsumptionBlock`.
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow`: recomputes the canonical digest and runs `#assertStateInvariants` before returning state.
