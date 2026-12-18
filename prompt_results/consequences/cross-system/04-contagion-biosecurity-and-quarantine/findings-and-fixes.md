# Findings and fixes - contagion, biosecurity and quarantine

All findings are **source-verified** in current `src/farmbench/**` unless marked otherwise. No runtime probe was authorized, so no finding rests on runtime evidence. Prior reports in this folder are **historical** leads only.

## Resolved since prior audit

| Prior id | Status | Current evidence |
|---|---|---|
| F-04-01 (High) - caller boolean clears a persisted honey residue violation | **Resolved on the attestation axis; residual gap re-filed as F-04-08** | `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` now ignores its `_verified` parameter and requires one of: colony honey disposed (`colony.honeyKg <= 0`), a colony `chainAudit` row with `stage: 'residue_test'` and `status: 'pass'`, or a passing honey-lot `residueTestResult`. A caller `verified: true` alone returns `cleared: false`. The residual cross-colony match and the still-advertised `verified` argument are F-04-08. |
| F-04-02 (Medium) - confirmed material-vector episode does not follow herd replacement | **Still open** | `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` copies `disease`, `quarantineUntilDay`, outstanding treatments, `evasionMarker` and `materialVectorEpisodeIds`, but `#activeMaterialVectorEpisode` matches `episode.herdId === herdId` and the farm-level episode is never re-keyed. Current gap is stated in F-04-05. |
| F-04-03 (Low) - treatment record id can collide for one group in one tick | **Still open** | `src/farmbench/engine/livestock-health.ts#recordTreatment` still builds `TRT-<groupId>-<startedTick>` plus an optional caller suffix. Re-filed as F-04-13. |

## F-04-04 - Critical - Persisted disease episode never expires; quarantine and control zone can never end by time

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (the `tick.updateLivestock({ ...herd, ...(activeDisease === undefined ? {} : { disease: activeDisease }), ... })` call around lines 1613-1620) and `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`.
- **Caller chain**: `src/farmbench/engine/livestock.ts#createLivestockSystem` (Night tick) -> `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` -> `diseaseAdvance = advanceHerdDisease({ ...herd, head: headAfterFox }, ...)` -> `let activeDisease = diseaseAdvance.herd.disease` -> `tick.updateLivestock` -> `src/farmbench/engine/livestock.ts#updateLivestock` (which spreads `...group`).
- **Persisted before/after**: `HerdState.disease = { pathogen, severity, daysRemaining: 1, quarantined: true, ... }` before Night; `advanceHerdDisease` returns a herd with `disease` removed when `daysRemaining <= 0`, but the update input still spreads the original `herd` carrying `daysRemaining: 1`, and `updateLivestock` returns `{ ...group, ... }` with that stale object. After Night: `HerdState.disease.daysRemaining` is still `1` and `quarantined: true`. The cycle repeats forever.
- **Ledger/NAV effect**: no direct posting, but `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` returns `QUARANTINE_BLOCK` on every outlet forever, `src/farmbench/engine/livestock-tick-helpers.ts#diseasePenalties` keeps applying `severity * 2` health penalty and `severity * 0.05 / 365` mortality every Night, and terminal herd NAV through `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` keeps the health/condition drag. The only exit is the paid vet path (`src/farmbench/engine/livestock/call-vet.ts#callVetLivestock`, 8,000c plus a vet script), which is not the documented time expiry.
- **Exact fix**: in `advanceHerdForTick`, build the herd passed to `updateLivestock` from `diseaseAdvance.herd` (or explicitly omit `disease` when `activeDisease` is undefined), e.g. `const { disease: _stale, ...herdWithoutStaleDisease } = herd;` and spread that base, then add `...(activeDisease === undefined ? {} : { disease: activeDisease })`. Keep the pen-SEIR replacement branch unchanged. Add a unit test that a herd with `daysRemaining: 1` has no `disease` after one Night.
- **Positive regression**: herd with `disease.daysRemaining = 1`, run one Night -> `disease` absent, `standstillStatus(herd).active === false`, `livestockSaleGate` no longer returns `QUARANTINE_BLOCK` (unless another gate fires), and one final disease mortality debit posts.
- **Negative regression**: herd with `daysRemaining = 2`, run one Night -> `daysRemaining === 1`, quarantine still blocks; a second Night clears it. Replaying the same Night twice produces the same state hash.

## F-04-05 - High - Material-vector health episode has no end writer and blocks the herd permanently; replacement sheds it

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode` writes `HealthEpisodeState` with `startedYearIndex/startedDay`, `vectorKind: 'material'`, `materialLotId`, and never writes `endedYearIndex/endedDay`; `#activeMaterialVectorEpisode` treats a missing end as active for every later ordinal. The only reader of the end fields is that same function. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` calls it.
- **Caller chain**: `src/farmbench/tools/livestock/registry-livestock.ts` `feed` action -> `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure` -> `#appendMaterialVectorEpisode`; also Night tick `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` writes `materialVectorEpisodeIds` markers. Sale: `livestockSaleGate` -> `activeMaterialVectorEpisode(state, herd.id, ordinal)` -> `QUARANTINE_BLOCK`.
- **Persisted before/after**: `FarmState.healthEpisodes` before: `[]` or previous rows. After one contaminated feed: one row `{ id: 'MATVEC-<lot>-<year>-<day>', herdId, pathogen, startedYearIndex, startedDay, vectorKind: 'material', materialLotId }` with no end. It stays forever; `FarmState.healthEpisodes` is bounded to `FOUNDATION_BOUNDS.maxHealthEpisodes` (64), so only 64 later episodes can evict it, and the herd marker `materialVectorEpisodeIds` blocks only `MATERIAL_VECTOR_MARKER_FRESH_DAYS` (14) days.
- **Ledger/NAV effect**: the herd cannot be sold, culled, processed or depopulated through any outlet while the episode is active; its live NAV is stranded. If the herd is replaced through `buy_livestock` with `replacesHerdId`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps` -> `migrateHerdHealthStamps` carries the marker list and disease but not the farm-level episode, and the retired herd is not removed from `state.livestock`; the replacement herd's id does not match `episode.herdId`, so the replacement can sell after the 14-day marker window. That is the herd-replacement bypass named in the audit prompt.
- **Exact fix**: give the episode a bounded, state-owned life and a lawful clearance. Add `endedYearIndex/endedDay` writes on (a) paid veterinary clearance of the source lot/herd, and (b) an absolute deadline derived from the persisted start plus a published quarantine window; make `activeMaterialVectorEpisode` ignore an episode past its deadline, and re-key open episodes to the replacement herd id in `migrateHerdHealthStamps` (or match by `MATVEC-` keys). Expose the remaining days and the clearing tool in observation.
- **Positive regression**: feed a contaminated lot -> episode row exists -> after the published deadline (or paid clearance) `livestockSaleGate` returns `OK` and the row carries an end date; a replay does not re-open it.
- **Negative regression**: feed a contaminated lot, replace the herd on the same day -> the replacement herd still returns `QUARANTINE_BLOCK` naming the episode; a second feed of the same lot on the same day creates no second episode.

## F-04-06 - High - Egg lots leave the herd during treatment withdrawal with no persisted hold; the withdrawal clock is the only gate and it expires

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (milk is withdrawal-gated and dumped, but the egg branch around line 1534 only applies `src/farmbench/engine/species-husbandry.ts#collectableFloorEggUnits`; the minted egg lot around lines 1990-2030 carries `grade`/`quarantined`/`storageQuality`/`origin` but no `lotHoldUntilTick` or withdrawal stamp). Sale reads `src/farmbench/engine/livestock-sale-gate.ts#livestockLotWithdrawalBlock` with the herd's **current** treatment clock, and `src/farmbench/engine/food-safety.ts#residueTestOutcome` prices residue risk from `withdrawalActive` at sale time.
- **Caller chain**: `manage_livestock action=collect product=eggs` -> `collectLivestock` -> lots appended to `state.inventory`; later `sell_product` -> `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` -> `livestockProductGateBlock` -> `livestockSaleGate` (withdrawal while still active) -> `residueTestAcrossLots` (withdrawal no longer active after expiry).
- **Persisted before/after**: `HerdState.treatments` carries an outstanding course; `collect` mints `InventoryLotState` for eggs with no withdrawal/hold field and clears the herd's floor-egg state. After the withdrawal ticks elapse, the same lot has no persisted mark that it was produced under treatment, so the sale gate sees a clean herd and the residue draw sees `withdrawalActive: false`.
- **Ledger/NAV effect**: the lot is minted at catalog value (inventory debit / livestock sales credit), then sold for cash with no residue rejection - a positive cash and NAV path for a product that should have been withheld or dumped. No fine is ever posted.
- **Exact fix**: in `collectLivestock`, for every product, resolve the herd's longest outstanding withdrawal with `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; for eggs (and raw-meat collects) either refuse (matching milk's dump path) or stamp the minted lot with `lotHoldUntilTick = startedTick + withdrawalTicks` (absolute tick) and, for residue-tested products, a persisted withdrawal provenance the sale gate reads. Keep `dispose`/dump as the lawful path.
- **Positive regression**: treat a layer herd with a 40-tick withdrawal, `collect product=eggs` -> either refused with `WITHDRAWAL_BLOCKED` or the lot carries a hold; after the ticks expire, `sell_product` still refuses that lot with `RESIDUE_HOLD_ACTIVE` until the hold expires.
- **Negative regression**: untreated herd collect -> egg lot has no hold and sells normally; milk collect during withdrawal still dumps and mints no lot.

## F-04-07 - High - `clinicalSick` latches forever after a standstill or vet clearance; only an unnecessary treatment clears it

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` and `#clinicalRecoveryComplete`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (clinical patch around lines 1742-1762); `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` clears only `disease`.
- **Caller chain**: `manage_livestock action=report_disease` -> `src/farmbench/engine/livestock-reportable.ts#orderStandstill` writes `disease.severity = 0.6` (1 for HPAI) -> Night `deriveClinicalSick` sees `severity >= 0.5` -> `clinicalSick: true`. Later the herd's disease is cleared by `callVetLivestock` or (intended) expiry, but `recoveryComplete` is `newInfection === null && clinicalRecoveryComplete(herd, tick)`, and `clinicalRecoveryComplete` returns `false` when `herd.treatments.length === 0`. `deriveClinicalSick` then returns `input.clinicalSick === true`, and the tick writes `{}` because the value is unchanged and there is no health history. The sale gate refuses with `CLINICAL_SICK` forever.
- **Persisted before/after**: `HerdState.clinicalSick: true` before and after vet clearance; `disease` removed. No field records that the clinical episode is resolved.
- **Ledger/NAV effect**: every live and product outlet refuses the herd; only a paid `treat` course (which posts a treatment record and eventually completes withdrawal) can clear the flag, even when no disease remains. The herd is otherwise stranded.
- **Exact fix**: make recovery state-owned. Clear `clinicalSick` when the persisted disease is gone through a cleared-by-vet stamp (write `clinicalSick: false` in `callVetLivestock` when no precision failure remains), or when a persisted diagnostic (`src/farmbench/engine/care.ts#recordHerdDiagnostic`) records recovery. Do not require a treatment course for a herd that was never treated. Keep the hard refusal while a disease, failed precision record or active withdrawal exists.
- **Positive regression**: report HPAI on a layer flock, call vet, advance one Night -> `clinicalSick` false and `livestockSaleGate` no longer returns `CLINICAL_SICK` (it may still return other blocks); `get_herd_status` shows the resolved episode.
- **Negative regression**: herd with a failed precision record or active withdrawal -> `clinicalSick` stays true and the sale gate refuses; a caller-supplied health/grade label cannot clear it.

## F-04-08 - Medium - Honey residue clearance accepts any passing honey lot, and `verified` is still advertised though ignored

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` (`lotResample = state.inventory.some(...)` matches any `honey_extracted` lot with a passing `residueTestResult`, with no colony/source match); `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` still declares `verified` in `inputSchema`, describes it as required, forwards it, and does not echo it in `ignoredArgs`.
- **Caller chain**: `TOOL_REGISTRY` `clear_honey_residue` -> `clearApiaryResidueViolation(state, colonyId, input['verified'] === true)`.
- **Persisted before/after**: `apiary[colonyId].colony.chemicalResidueViolation: true -> false` when a different colony's honey lot has a passing residue result. No new test row, sample id or fee is bound to the cleared colony.
- **Ledger/NAV effect**: no cash posts; `apiarySaleBlocked`/`honeyTradeBlocked` stop refusing the targeted colony's honey, so a held load becomes saleable for free.
- **Exact fix**: require a passing `residueTestResult` on a honey lot whose `origin`/`sourceApiaryColonyId` resolves to the same colony (or a colony `chainAudit` row), and remove `verified` from the schema/description or echo it in `ignoredArgs`.
- **Positive regression**: colony A violation, colony B clean honey lot tested -> `clear_honey_residue { colonyId: A }` refused; test colony A's own lot -> clears once.
- **Negative regression**: `clear_honey_residue { colonyId: A, verified: true }` with no test evidence -> refused and the flag stays.

## F-04-09 - Medium - Disease/quarantine notices and alerts do not name a registered enabling tool, and an active disease quarantine raises no herd alert

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no entry for `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, `AVIAN_EVASION`, `STANDSTILL_ORDER` or `DISPOSAL_COMPOUND`; `#noticeEnablingTool` therefore returns `undefined` for them. The only biosecurity alert is `biosecurity:standstill:<herd>` for an **arrival** standstill (around line 3226), pointing at the read-only `get_livestock_movements`. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` maps `QUARANTINE_BLOCK` to `manage_livestock action:standstill_status`, which is a read, not a clearing action.
- **Caller chain**: Night notices from `advanceHerdForTick` -> `buildObservation` notice slice -> `noticeEnablingTool`; sale refusal from `livestockSaleGate` -> outlet data.
- **Persisted before/after**: `NoticeState` rows exist with no `enablingTool`; `HerdState.disease.quarantined` is not projected into any alert with severity/ids/deadline.
- **Ledger/NAV effect**: none directly; the agent is not told which paid action (`call_vet` after `issue_vet_script`, `treat`, `quarantine_herd`, `depopulate`, disposal) can clear the block, which is an accountability gap rather than a cash bug.
- **Exact fix**: add explicit mappings for every disease notice code to a registered clearing tool (e.g. `manage_livestock action:call_vet` when a vet script exists, else `issue_vet_script`), project an active `disease.quarantined`/material episode into a herd alert carrying pathogen, days remaining and enabling tool, and make `livestockSaleEnablingTool('QUARANTINE_BLOCK')` return a mutating recovery action (or a status read plus the real action).
- **Positive regression**: herd infected at Night -> observation contains an alert with `herd.id`, pathogen, days remaining and a resolvable `enablingTool`; a text-only agent can follow it.
- **Negative regression**: clean herd -> no disease alert; an unknown code still yields no phantom tool.

## F-04-10 - Medium - Processor slot bookings are keyed to today while the slot plan can assign a future day, so two deliveries can overbook the same future slot

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts` `processor_delivery` (slot plan around lines 720-759, `deliveredToday = slot.slotDay === state.clock.day ? headCount : 0`, booking at lines 850-859 with today's `yearIndex/day`); `src/farmbench/tools/registry/markets.ts` `send_to_processing` (acceptance at lines 1750-1762 with today's `bookedHead`, booking at lines 1944-1950 with `state.clock.yearIndex/day`).
- **Caller chain**: tool -> `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (horizon 7) -> when today's capacity is exhausted it accepts `tomorrow` -> `#withProcessorSlotBooking` books today's key.
- **Persisted before/after**: `extendedSystems.processorSlotLedger['processor:<todayYear>-<todayDay>']` stays unchanged when the slot is tomorrow; the scheduled processing item is stamped `dueYearIndex/dueDay` for tomorrow. A second call the same day can also receive tomorrow's slot because `processorBookedHead` for tomorrow is never read. Two items then land on one day's capacity.
- **Ledger/NAV effect**: two processor deliveries remove head twice and post two receivables for the same slot; capacity is not reserved, so settlement can exceed the processor's published daily head. No value is minted, but the capacity gate is not authoritative.
- **Exact fix**: derive the slot-day key (`processorSlotLedgerKey({ processorId, yearIndex, day: slot.slotDay })` with the year rollover rule) and book against it; pass `requestedHead`, `bookedHead` for that day and `dailyCapacityHead` into `processorDeliveryAcceptance`.
- **Positive regression**: fill today's capacity, deliver once (slot tomorrow), deliver again -> second call returns `NO_DELIVERY_SLOT` or books tomorrow's key without exceeding it.
- **Negative regression**: first delivery today books today's key and a retry is refused; a replay does not double-book.

## F-04-11 - Medium - Reportable pathogens can be declared from a caller label with no persisted outbreak or evidence, opening a standstill and a 50% depopulation indemnity

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (HPAI is guarded, but only by `fromLiveOutbreak || existingDiseaseRecord || approvedEvidence`; `existingDiseaseRecord` accepts any disease, not a matching HPAI record; every other reportable pathogen has no guard at all) -> `src/farmbench/engine/livestock-reportable.ts#orderStandstill` -> `#depopulationPlan` (indemnity `DEPOPULATION_INDEMNITY_RATE` 0.5).
- **Caller chain**: `manage_livestock action=report_disease pathogen=foot_and_mouth` on a healthy herd -> disease object persisted with `quarantined: true` -> `manage_livestock action=depopulate all:true reason:...` -> cash indemnity plus write-off.
- **Persisted before/after**: `HerdState.disease` from `undefined` to a reportable disease; then head/value removed and `gov_payments` credited. No prior outbreak, test, or chain-audit artifact is required for FMD/TB/brucellosis/anthrax/scrapie/BSE/ASF/PRRS/respiratory.
- **Ledger/NAV effect**: cash debit for 50% of removed value (indemnity), livestock write-off for 100%, so NAV falls by about 50% of the herd value while cash rises; an agent can convert a blocked or worthless herd into cash, and can manufacture a standstill.
- **Exact fix**: require a persisted matching disease record (`herd.disease?.pathogen === pathogen`) or a chain-audit evidence artifact bound to the herd for **every** reportable pathogen, not only HPAI, and make `existingDiseaseRecord` require a matching pathogen. Publish the refusal's enabling tool.
- **Positive regression**: healthy herd -> `report_disease foot_and_mouth` returns `PRECONDITION_FAILED` with `enablingTool`; no disease is written.
- **Negative regression**: live HPAI outbreak on a layer flock -> report succeeds and persists the calibrated zone; FMD on a herd already carrying FMD -> order succeeds.

## F-04-12 - Medium - Per-head SEIR prevalence installs a `quarantined:false` disease object, so infected head can be sold after the aggregate episode clears

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (lines ~1185-1207): when `headSeirPrevalencePct > 0` and `activeDisease === undefined`, it creates `{ pathogen: 'respiratory', severity, daysRemaining: 14, quarantined: false, withinHerdPrevalencePct }`.
- **Caller chain**: `advanceHerdDetail` -> `penSeirPrevalencePct(herd.individuals)` -> the branch; then `livestockSaleGate` reads `herd.disease.quarantined === true` for `QUARANTINE_BLOCK`.
- **Persisted before/after**: after vet clearance, `HerdState.disease` becomes a prevalence-only object with `quarantined: false` while `HerdState.individuals` still carries `exposed`/`infected` animals. Before the next Night, the gate can permit sale.
- **Ledger/NAV effect**: infected animals are sold at normal gate terms; no quarantine settlement or withholding applies.
- **Exact fix**: when pen prevalence is positive, either keep `quarantined: true` until `penSeirPrevalencePct === 0` or block sale directly from persisted animal `healthStatus` in `saleGateForHerd` (a pen with exposed/infected head refuses all-head sales and blocks those ids on subset sales).
- **Positive regression**: force one infected animal in a pen, clear the aggregate disease, attempt sale -> `QUARANTINE_BLOCK` (or `WITHDRAWAL_ACTIVE` with the infected ids in `blockedIds`).
- **Negative regression**: clean pen -> gate `OK`; recovered animals do not block.

## F-04-13 - Low - Treatment record id can collide for one group in one tick (prior F-04-03)

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-health.ts#recordTreatment` builds `TRT-<groupId>-<startedTick>` plus an optional suffix.
- **Caller chain**: `manage_livestock action=treat` -> `recordTreatment(herd.id, product, clock.ticks, withdrawalTicks, animalIds)`; `manage_dairy treat_mastitis` supplies a suffix; other writers (parasites, herd work, nutrition) may not.
- **Persisted before/after**: two courses for one group in one tick share an id in `HerdState.treatments`; `treatmentPrecision` filters by id and can drop one; `blockingTreatmentId` and `withdrawalCauseView` conflate them.
- **Ledger/NAV effect**: none by itself, but a dropped precision record can make `clinicalRecoveryComplete` read the wrong course.
- **Exact fix**: always append a deterministic suffix (product slug plus a persisted sequence) or assert uniqueness at the writer.
- **Positive regression**: two treatments same group/tick -> distinct ids and the longest withdrawal blocks.
- **Negative regression**: single treatment keeps the published id form and existing fixtures.

## F-04-15 - Medium - Treatment and milk screen are free: no cash, no medicine inventory consumed

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` records `recordTreatment` and `treatmentPrecision` but contains no `postLedgerEntry`, no inventory debit and no cost guard; `src/farmbench/tools/livestock/registry-livestock.ts#milkScreenLivestock` likewise posts no lab fee.
- **Caller chain**: `manage_livestock action=treat` -> `manageLivestockHusbandry` -> `treatLivestock`; `manage_livestock action=milk_screen` -> `milkScreenLivestock`.
- **Persisted before/after**: `HerdState.treatments[]` gains a course and `treatmentPrecision[]` a row; `finance.cashCents` and `state.inventory` are unchanged.
- **Ledger/NAV effect**: zero. A treatment can clear `clinicalSick` and start a withdrawal at no cash cost, so the only price is time. Repeated calls in one tick append duplicate courses (F-04-13).
- **Exact fix**: consume a persisted medicine lot or post a published treatment fee (`veterinary`/`chemical` debit, cash credit, `payOrAccrue` remainder) under a once key per herd/tick/product; echo caller price arguments. Do the same for the milk screen or bind it to the paid residue-lab path.
- **Positive regression**: one treatment posts exactly one balanced entry and reduces the medicine lot by the labelled dose; a cashless farm books the remainder to `accounts_payable`.
- **Negative regression**: a retry in the same tick is idempotent (no second entry) and a herd with no disease/treatment keeps a byte-identical state.

## F-04-16 - Low - A failed residue test posts no fine and no payable when cash is short

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` - `fined` is `null` unless `!alreadyPosted && fineCents > 0 && rejected.finance.cashCents >= fineCents`.
- **Caller chain**: `sell_product` -> `sellLivestockProduct` -> `residueTestAcrossLots` failure -> fine branch.
- **Persisted before/after**: `InventoryLotState.residueTestResult` is persisted as failed; `LedgerState`, `finance.cashCents` and `accounts_payable` are unchanged; `extendedSystems.marketSalePaths.residueFinePosted[fineKey]` is not stamped.
- **Ledger/NAV effect**: a 30,000c liability is skipped; the farm can retry later with cash and post it then, or never retry. The refusal itself (zero payable) still applies.
- **Exact fix**: replace the cash check with `src/farmbench/engine/ledger.ts#payOrAccrue` under the same `residueFineOnceKey`, so cash covers what it can and the remainder books to `accounts_payable`.
- **Positive regression**: zero-cash farm fails a residue test -> `fines` debit 30,000, `accounts_payable` credit 30,000, once; retry posts nothing.
- **Negative regression**: a passing test posts no fine and a second failure in another year still posts once for that year.


## F-04-14 - Low - `enableDisposalCompounding` is declared and validated but never read; disposal compounding charges on every run

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (no flag read), `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` (calls it unconditionally), the flag declaration at `src/farmbench/engine/livestock-husbandry.ts` (~line 48) and `src/farmbench/engine/state/invariants-extra.ts` (~line 2738).
- **Caller chain**: Night finance composer -> `disposalCompoundingNight` -> `advanceDisposalCompounding`.
- **Persisted before/after**: `extendedSystems.disposalCompoundedMovementIds` grows and `fines`/`cash` (or `accounts_payable` via `payOrAccrue`) are debited even when the caller set the flag `false`.
- **Ledger/NAV effect**: a compounded fine up to `DISPOSAL_COMPOUND_CAP_CENTS` (30,000c) per stale death per night, regardless of the documented opt-in; `disposalCompoundingPreview` is then not merely a preview.
- **Exact fix**: either gate the charge in `disposalCompoundingNight`/`advanceDisposalCompounding` on `state.extendedSystems?.enableDisposalCompounding === true`, or delete the flag and update the committed docs (which this audit may not edit). Prefer the gate to match the published contract.
- **Positive regression**: flag false -> stale dead stock posts no compounded fine and only the preview; flag true -> one fine per death movement per night, keyed.
- **Negative regression**: two Night re-runs with the flag true post once for the same night key.
