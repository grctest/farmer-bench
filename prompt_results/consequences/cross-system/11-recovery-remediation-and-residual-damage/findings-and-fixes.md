# Findings and fixes - recovery, remediation and residual damage

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for persistence claims). No runtime probe, test, lint, typecheck, `lat check`, full check or live provider was run.

Evidence classes: **source-verified** (read in `src/farmbench/**` this session), **committed-artifact** (`lat.md/`, `README.md`, `CHANGELOG.md`), **historical** (prior reports only). No **runtime-probed** claim appears.

## Resolved since prior audit

The prior report in this folder is historical. Its findings are re-checked against current source:

| Prior id | Prior severity | Current status | Implementing symbol / current gap |
|---|---|---|---|
| F-11-01 - free attestation clears a persisted honey residue hold | High | **Partially resolved** | `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation` no longer trusts the caller boolean (`_verified` is ignored) and requires `disposed` honey, a passing chain-audit re-sample, or a passing honey lot result. Remaining gaps: the lot/audit evidence is not bound to the affected colony or to the violation date (M-01), and the declared `verified` argument is silently ignored without an `ignoredArgs` echo (L-01). |
| F-11-02 - drying removes the wet-holding history with the clock | Low | **Still open** | `src/farmbench/engine/drying.ts#clearWetClockIfDry` still sets `wetHoldingHours` and `wetHoldingLimitHours` to `undefined` (L-03). |
| F-11-03 - treatment ids can collide within one group and tick | Low | **Still open** | `src/farmbench/engine/livestock-health.ts#recordTreatment` still builds `TRT-<groupId>-<startedTick>` with an optional suffix; `treatments` is also unbounded and unvalidated (L-02). |

## Findings (severity-ranked)

### H-01 - High - A persisted residue-test failure bricks the lot: no re-test, no lawful disposal

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts#withPersistedResidueResults` (writer), `#lotConsumptionBlock` (refusal reader), `#lotGradeHoldQuarantineBlock` (disposal reader), `#disposeRefusedLot`; `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` and `#cancelResidueTest`; `src/farmbench/tools/registry/markets.ts` sale branch that persists the outcome before `sellLivestockProduct`.
- **Caller chain:** `sell_product` / honey/other livestock-product sale → `residueTestAcrossLots` → `withPersistedResidueResults` (persists pass *and* fail on every tested lot) → `sellLivestockProduct` rejects on a failed result. Later: `lotConsumptionBlock` refuses the lot at every shared outlet; `run_residue_test` returns `alreadyTested` with the same failed result and no fee; `cancel_residue_test` returns `ALREADY_TESTED`; `disposeRefusedLot` calls `lotGradeHoldQuarantineBlock`, which does not read `residueTestResult`, and returns `LOT_NOT_REFUSED`.
- **Persisted before/after:** lot `residueTestResult` absent → `{tested:true, passed:false, reason:'RESIDUE', fineCents:30000}` (immutable). Grade/hold/quarantine unchanged. NAV residue bucket moves `0 → -500` (clamped at `-RESIDUE_NAV_BUCKET_CAP_CENTS`).
- **Ledger effect:** one once-keyed `fines` debit / `cash` credit at the outlet (`<product>:<lot>:<year>`); no disposal posting is reachable.
- **Exact fix:** make the persisted failed result a first-class refusal in `lotGradeHoldQuarantineBlock` (for example return `{code:'UNSOUND_LOT', enablingTool:'sell_direct'}` when `lot.residueTestResult?.tested === true && passed === false`) so the existing forced-sale fallback at `src/farmbench/tools/registry/market-channels.ts#disposeRefusedLotForForcedSale` can call `disposeRefusedLot` to post the once-keyed integer-cent disposal and remove the lot. Alternatively allow a paid re-test after the withdrawal/risk source clears by keying the persisted result to the risk state. Do not simply delete the result.
- **Negative regression:** seed a lot with `{tested:true, passed:false}` and no grade/hold; invoke `sell_product` and then the forced-sale disposal path. Assert: cash refuses with the residue hold; `disposeRefusedLot` **succeeds** once, posts `losses`/`cash`, removes the lot, and `get_nav_breakdown` residue bucket returns to 0. In the current build the disposal assertion fails with `LOT_NOT_REFUSED`.
- **Positive regression:** a lot with `{tested:true, passed:true}` sells at the engine quote and is never offered for disposal; a lot with no result is unchanged.

### H-02 - High - A residue-failed raw lot is laundered through value-added processing into a saleable finished good

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (consumes the lot, writes `processed_*` without checking or inheriting `residueTestResult`), `#finishedGoodSaleGate` (reads spoilage, expiry, traceability and inherited withdrawal only), `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- **Caller chain:** `process_value_added_batch` → `processValueAddedBatch` (probes withdrawal only) → consumed raw lot (with failed residue) disappears → `VAL-LOT-...` created → `sell_product`/`sell_direct` → `finishedGoodSaleGate` (no residue read) → cash.
- **Persisted before/after:** source lot carries `residueTestResult {tested:true, passed:false}` → consumed (fully or partially); output lot has no residue result; batch records `sourceLotId`. NAV residue bucket `-500 → 0` for a fully consumed lot without any disposal.
- **Ledger effect:** processing labour/energy debit / cash credit; then a normal sale income posting. No fine, no disposal.
- **Exact fix:** in `processValueAddedBatch`, read `source.residueTestResult` before consuming. If it failed, either refuse with a registered code, or copy the result onto the output lot and persist it on the batch, and make `finishedGoodSaleGate` probe the batch's `sourceLotId` residue result. Prefer inheritance plus a gate so a partially consumed lot stays consistent.
- **Negative regression:** create a milk lot with `{tested:true, passed:false}`, wait out any withdrawal, call `process_value_added_batch` (cheese line). Assert: the call is refused, or the output lot carries the failed result and `sell_product` refuses it; NAV residue bucket does not increase. In the current build the output sells and the bucket loss disappears.
- **Positive regression:** a clean milk lot processes normally, and the finished good sells at the register price.

### M-01 - Medium - Honey residue clearance accepts evidence from any honey lot or an undated chain-audit pass

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`.
- **Caller chain:** `clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue`) → engine. The function finds the colony, then accepts `honeyKg <= 0`, **any** inventory lot with `productId === 'honey_extracted'` and `residueTestResult.tested && passed`, or **any** chain-audit row with `stage === 'residue_test' && status === 'pass'` (no date check).
- **Persisted before/after:** `apiary[i].colony.chemicalResidueViolation true → false`; no new evidence row, no date, no colony binding.
- **Ledger effect:** none (the passing test may have been paid elsewhere, but no cost is bound to this clearance).
- **Exact fix:** require the passing lot to be traceable to `colonyId` (stamp the source colony on extracted honey lots) and require the chain-audit pass row to be dated after the violation was recorded (stamp `violationYearIndex/Day` when the forced treatment sets the flag). Refuse otherwise with the enabling tool.
- **Negative regression:** colony B has a violation; colony A has a passing honey lot. `clear_honey_residue {colonyId:B}` must be refused and `apiarySaleBlocked` must stay true.
- **Positive regression:** a passing test on colony B's own honey, dated after the violation, clears exactly once.

### M-02 - Medium - The clinical-sickness sale hold is sticky after natural recovery

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-health.ts#deriveClinicalSick` and `#clinicalRecoveryComplete`; Night writer `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- **Caller chain:** Night tick passes `recoveryComplete: newInfection === null && clinicalRecoveryComplete(herd, ticks)`; `clinicalRecoveryComplete` returns `false` when `treatments.length === 0`. A herd that was critical once and then recovered naturally (disease clears after 14 days, `advanceHerdDisease`) keeps `clinicalSick: true`, and `livestockSaleGate` refuses every live-animal and product outlet with `CLINICAL_SICK`.
- **Persisted before/after:** `clinicalSick true` stays true after `disease` is removed and health recovers; only a new treatment course plus withdrawal can clear it.
- **Ledger effect:** none directly; it blocks sales and pushes a treatment cost (and withdrawal) that would otherwise be unnecessary.
- **Exact fix:** compute recovery from state: no active disease, `healthPct > 30`, `conditionScore > 2`, `prevalencePct <= 10`, and no failed precision record - even with zero treatments. Keep the withdrawal requirement when treatments exist.
- **Negative regression:** herd with active disease severity `0.6` stays `clinicalSick` and refused.
- **Positive regression:** herd whose disease cleared and health recovered with zero treatments clears `clinicalSick` on the next Night and sells.

### M-03 - Medium - Repair quote and repair NAV gain use different scales, so repair is NAV-positive below 75% condition

- **Evidence class:** source-verified (arithmetic from source constants); committed-artifact for the contradicting claim in `lat.md/machinery-labor.md`.
- **Where:** `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (prices `resaleValueAtCondition(machine, machine.condition)` = full basis × condition) versus `#repairValueGainCents` (prices `realisticResaleValueCents`, which applies hours/age and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25); combined by `#repairNetNavCents`.
- **Caller chain:** `repair_machine` → `machineRepairQuote` → `dealerRepairQuoteCents`; result data publishes `valueGainCents` and `netNavCents`.
- **Persisted before/after:** condition `c → c+g`; `resaleValueCents` recomputed. For full basis `V` and gain `g`, `netNav = V·g/100·(0.75 − c/100)` - positive for every `c < 75`.
- **Ledger effect:** `repairs` debit = parts + labour; cash/inventory credits. The NAV gain can exceed the cash charge.
- **Exact fix:** price the quote from the same basis the gain uses (`realisticResaleValueCents(machine, machine.condition, asOf)`), or make the gain use `resaleValueAtCondition`; add a readout assertion that `repairNetNavCents <= 0` unless the machine is out of service (capacity value is not NAV).
- **Negative regression:** worn machine at condition 20, `repair_machine {conditionGain:20}` must not raise NAV more than the cash charged; assert `netNavCents <= 0` in tool data and compare `computeNav` before/after.
- **Positive regression:** an out-of-service machine is returned to service, and its sale quote stays below a never-worn comparator (hours/haircut residual).

### M-04 - Medium - A second shop job can be opened on a machine already down, overwriting its downtime

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/shop.ts#openRepairJob` (no `outOfService`/`readyTick` guard, no per-machine job guard), `#completeRepairJob` (clears `outOfService` and `readyTick` unconditionally).
- **Caller chain:** `manage_shop action:open` twice on the same machine → second job overwrites `readyTick` (possibly shorter with express/yard) → `manage_shop action:complete` for either job returns the machine to service while the other paid job is still open.
- **Persisted before/after:** one open job → two open jobs; `readyTick` overwritten; `outOfService false` after the first completion with an incomplete second job.
- **Ledger effect:** two repair charges for one downtime; the second condition gain is applied later for no additional cash.
- **Exact fix:** refuse `openRepairJob` when `machine.outOfService === true && (machine.readyTick ?? 0) > clock.ticks` with `REPAIR_ALREADY_PENDING` (mirroring `repair_machine`), and keep `outOfService` true in `completeRepairJob` while another incomplete job for the same machine exists.
- **Negative regression:** open job 1, then `manage_shop action:open` for the same machine returns `REPAIR_ALREADY_PENDING` and posts no second charge.
- **Positive regression:** one job opens, completes at its ready day, clears downtime and applies exactly one gain.

### M-05 - Medium - The generic treatment action is free: cure and withdrawal stamp cost nothing

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` (no ledger posting, no inventory consumption, no labour charge).
- **Caller chain:** `manage_livestock action:treat` → `manageLivestockHusbandry` → `treatLivestock`.
- **Persisted before/after:** `treatments[]` grows and mastitis may clear; cash and inventory unchanged.
- **Ledger effect:** none.
- **Exact fix:** consume a treatment product lot (or post a priced medicine debit) once per recorded treatment id before appending the record; refuse with `INSUFFICIENT_FUNDS`/`INSUFFICIENT_INVENTORY` when unpaid.
- **Negative regression:** no cash and no medicine lot → `treat` is refused and no treatment record is written.
- **Positive regression:** a funded course posts one balanced entry and records one withdrawal.

### L-01 - Low - `clear_honey_residue`'s declared `verified` argument is silently ignored and not echoed

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#clearHoneyResidue` (passes `input['verified'] === true` to `_verified`; never returns `ignoredArgs`); `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` records `clear_honey_residue: [{keys:['verified'], disposition:'echoed'}]`.
- **Caller chain:** `validateToolArgs` → `unsupportedToolArgs` accepts `verified` because it is audited as echoed; the handler then discards it without an echo, and the description promises "passing a verified re-sample (verified:true)".
- **Persisted before/after:** none from `verified`; only the engine's persisted-evidence branches clear the flag.
- **Ledger effect:** none.
- **Exact fix:** echo `verified` in `ignoredArgs` on every call that supplies it (or remove it from the schema) and correct the description to say clearance requires persisted disposal or re-sample evidence.
- **Negative regression:** `clear_honey_residue {colonyId, verified:true}` with no persisted evidence is refused and the result carries `ignoredArgs: ['verified']`.
- **Positive regression:** a persisted passing re-sample clears the flag once, and `verified` is still reported as ignored.

### L-02 - Low - Treatment records are unbounded and treatment ids can collide (prior F-11-03)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-health.ts#recordTreatment`; writers `registry-livestock-husbandry.ts#treatLivestock` and `registry-livestock-parasites.ts` (no suffix), versus `animal-care.ts` mastitis (phase suffix). No invariant bounds `herd.treatments`.
- **Caller chain:** any treatment tool appends; `checkLivestockSaleAllowed` and `treatmentPrecision` read by id.
- **Persisted before/after:** two courses on one herd in one tick can share `TRT-<herd>-<tick>`; `treatmentPrecision` (unique by `treatmentId`, capped 16) drops the earlier record's failure evidence.
- **Ledger effect:** none (treatment is free, M-05); the effect is lost precision evidence and unbounded hashed state.
- **Exact fix:** allocate the id from a persisted high-water sequence (e.g. `TRT-<herd>-<tick>-<seq>`) and add a bounded-retention rule plus an invariant for `treatments` (outstanding withdrawal records always kept).
- **Negative regression:** two courses in one tick produce distinct ids and both precision rows survive.
- **Positive regression:** one course keeps a stable, readable id and the withdrawal is unchanged.

### L-03 - Low - Drying deletes the wet-holding history with the clock (prior F-11-02)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/drying.ts#clearWetClockIfDry`.
- **Caller chain:** `dryGrainLot` and `dry_batch` → `clearWetClockIfDry` once moisture reaches the profile safe limit.
- **Persisted before/after:** `wetHoldingHours`/`wetHoldingLimitHours` present → removed; no retained stamp.
- **Ledger effect:** none.
- **Exact fix:** retain a bounded `wetHoldingHistory` entry (hours, year/day, target) while clearing the active clock.
- **Negative regression:** wet-hold then dry → active clock gone, history stamp present, grade unchanged by the stamp.
- **Positive regression:** a never-wet lot gains no stamp.

### L-04 - Low - `collect_waste` re-charges the container-return duty and rewrites collection day on every same-day call

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/operations.ts` `collect_waste` invoke; `src/farmbench/engine/waste-system.ts#chargeWasteDuty`.
- **Caller chain:** `collect_waste {collected:true}` → sets `lastCollectionDay/YearIndex` → `chargeWasteDuty('container_return')`, with no once key.
- **Persisted before/after:** first call `lastCollectionDay = today`, cash −duty; second call same day posts the duty again.
- **Ledger effect:** repeated `utilities` debit / `cash` credit.
- **Exact fix:** post under `waste-collection:<yearIndex>:<day>` and return `ALREADY_SETTLED` on a repeat; only advance the stamp when the duty posts.
- **Negative regression:** two calls in one day post one duty.
- **Positive regression:** the next due collection posts once.

### L-05 - Low - Cleaning an already-clean sprayer still charges the full 4,000-cent cleanout

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`.
- **Caller chain:** `manage_sprayer action:clean` twice.
- **Persisted before/after:** no residue and empty contamination map both times; cash −4,000 twice.
- **Ledger effect:** repeated `crop_protection`/`cash` posting.
- **Exact fix:** return `ALREADY_CLEAN` with no charge when the machine has no residue and no contamination entries.
- **Negative regression:** second clean posts nothing.
- **Positive regression:** a dirty machine cleans once for 4,000c and its field debit is recomputed.

### L-06 - Low - Dead-stock disposal charges even when no carcass is pending

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/predation.ts#chooseDisposalMethod`.
- **Caller chain:** `manage_predation action:dispose` → pay fee → `recordDisposalCareTask`, regardless of `uncollectedCarcassCount`.
- **Persisted before/after:** a `dispose` care task is recorded with no death to pair; `pairedDisposalClear` requires the disposal to be later than a death, so the paid task is wasted.
- **Ledger effect:** `veterinary`/`cash` debit for nothing.
- **Exact fix:** return `NO_DEAD_STOCK` before paying when `uncollectedCarcassCount(herd) === 0`.
- **Negative regression:** dispose with zero carcasses posts no cash and no care task.
- **Positive regression:** one carcass → one fee → one paired disposal.
