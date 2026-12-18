# Findings and fixes - sprayers and application

Evidence classes: **source-verified**, **committed-artifact**,
**runtime-probed** (none), **historical**. Prior reports are leads only.
Run identity: seed 1, standard/`realism_v1`, full observability, baseline
perturbation, pragmatist stance, 365 days (730 for carry-over).

## Resolved since prior audit

- **Prior F-03-03 (cold exposure charged to out-of-service sprayers) -
  RESOLVED.** `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`
  now returns the machine unchanged when `machine.outOfService === true` or
  `layUpCoverActive(state, machine, clock.yearIndex)` (lines 2622-2628). The
  prior finding was historical; the current source closes it.
- **Prior F-03-01 (storage expiry truncated at the crop-year boundary) -
  STILL OPEN.** `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide`
  still writes `expiryYearIndex: clock.yearIndex` and
  `expiryDay: Math.min(365, clock.day + ...)` (lines 838-842). Carried below as
  F-03-01 with current evidence.
- **Prior F-03-02 (pollinator notice ids recycled from list length) -
  PARTIALLY REFUTED, remainder STILL OPEN.** `#notifyPollinators` still builds
  `POLL-<year>-<day>-<field>-<notices.length>` (line 785), but notices are
  never pruned - the cap refuses new records - so `notices.length` is
  monotonic and the id-reuse mechanism cannot occur in the current source.
  What remains open is the missing per-field/day dedupe and the unvalidated
  `apiaryId`. Carried below as F-03-02.
- **Prior P3-01 / gate-01 claim that `sprayResidueRefusal` is "shared by every
  outlet" - STILL OPEN, and the prior claim was wrong.** A current full-source
  search finds `sprayResidueRefusal` only at its definition in
  `src/farmbench/engine/sprayer-hygiene.ts` (line 410); no outlet calls it.
  Carried below as F-03-05.

## Critical

None.

## High

### F-03-04 - High - Hygiene changeover and residue target the power unit or a caller-forged id, not the spray implement

- File/symbol: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
  (`sprayerMachineId = machineId || implementId`, lines 2023-2026; stamped
  into the effect at 2294-2297); `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`
  (`machineId = bookedMachineId ?? order.machineId`, lines 1358-1360;
  `recordSprayResidue` at 1374-1379).
- Caller chain: `spray_field` -> `createSprayWorkOrder` -> `changeoverReason`;
  scheduler completion -> `applySprayWorkOrder` -> `recordContamination` /
  `recordSprayResidue`.
- Before/after: before, the registered sprayer `S` carries residue mode
  `grass`. The agent binds tractor `T` as `machineId` and `S` as
  `implementId`. The changeover check reads `T`, which has no residue, so the
  booking passes and `S`'s grass residue is ignored. At completion the residue
  writer targets `T`: if `T` is registered it now carries `S`'s product
  history; if `T` is not registered the write is a no-op and `S` keeps its old
  residue forever. A caller can also supply an arbitrary `machineId` string;
  it is only sliced to 64 chars, never validated against owned machines.
- Persisted before/after: `sprayerHygiene.machines[S].residueMode` unchanged;
  `machines[T]` gains or ignores the residue; `field.sprayRateByProduct`
  advances on the real field.
- Ledger/NAV: no direct posting; the wrong machine is cleaned/sold/priced, so
  the real sprayer's contamination history is neither cleared nor discounted.
- Evidence class: **source-verified**.
- Exact fix: resolve the spray implement from the bound fleet in
  `planOperationCapacity`/`createOperationWorkOrder` (working machine,
  `configuredAttachmentId`, or catalog kind `sprayer`), persist it as
  `sprayerMachineId` at booking, reject unknown/undelivered/non-spray units,
  and use that one id for changeover, contamination, residue, cleanout,
  rinsate and lay-up. Echo caller ids in `ignoredArgs`.
- Regressions:
  - Positive: bind `T` + `S` with `S` residue `herbicide-grass`, book a
    broadleaf product -> expect `UNCLEANED_CHANGEOVER`; after
    `manage_sprayer clean {machineId:S}` -> booking succeeds.
  - Negative: `T` registered and `S` not; book with `machineId:T`,
    `implementId:S` -> assert completion writes residue to `S`, `T` stays
    clean; forge `machineId:'S'` while binding another unit -> assert the
    persisted `sprayerMachineId` is the resolved implement and the forged value
    is echoed, never applied.

### F-03-05 - High - Spray residue refusal is dead: no outlet consumes tank residue

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`
  (lines 410-438), `#RESIDUE_REFUSAL` (366), `#RESIDUE_REFUSAL_THRESHOLD`
  (373), `#SPRAY_RESIDUE_OVERRIDE_KEYS` (376-384).
- Caller chain: none. Current outlets checked: `market-sale-paths.ts#saleRefusalFor`,
  `food-safety.ts#sharedOutletLotBlock`, `machinery.ts#machineSaleQuoteCents`,
  `finance-credit.ts` collateral. `RESIDUE_REFUSAL` appears only in its own
  definition and comments.
- Before/after: before, field `F` has `contaminationByField[F] = 0.2`
  (above the 0.1 refusal threshold) and a sprayer carries residue. After, a
  grain lot harvested from `F` sells at its normal grade and price; the sprayer
  sells at its normal hammer; donation, feed diversion, salvage, insurance and
  collateral accept the same lot. No persisted refusal stamp exists.
- Ledger/NAV: the contaminated lot and machine realise full value, so NAV
  carries no residue haircut and no cleanup obligation is forced.
- Evidence class: **source-verified** (matches the historical P3-01 lead,
  independently re-checked).
- Exact fix: stamp origin field/machine provenance on the harvested lot, call
  `sprayResidueRefusal` from every crop/product outlet and from machine sale
  and pledge, and return its `code/reason/enablingTool/residueShare/ignoredArgs`
  uniformly. Do not let a caller `residue*` key clear it.
- Regressions:
  - Negative: contamination `0.2` on the origin field -> `sell_spot`,
    `sell_direct`, `settle_elevator`, donation, feed diversion and
    `pledge_collateral` all return `RESIDUE_REFUSAL` with
    `enablingTool: 'manage_sprayer clean'`; a caller `residueCleared:true` is
    echoed in `ignoredArgs` and does not clear it.
  - Positive: after cleanout the same lot sells; a lot from an uncontaminated
    field sells while `F` remains contaminated.

### F-03-06 - High - Sprayer hygiene is opt-in: an unregistered sprayer has no residue, changeover or contamination consequence

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor` (138-140),
  `#changeoverReason` (277-290), `#recordSprayResidue` (229-250),
  `#registerSprayer` (192-226); `registry-work-orders.ts` line 2026.
- Caller chain: `spray_field` -> `createSprayWorkOrder` -> `changeoverReason`
  (returns `undefined` when the seam is absent) -> completion ->
  `recordSprayResidue` (returns state unchanged when absent).
- Before/after: the opening state has no `extendedSystems.sprayerHygiene`
  (only `manage_sprayer register` creates it). An agent can complete unlimited
  sprays with no residue record, no changeover refusal and no contamination.
  Nothing penalises staying unregistered.
- Ledger/NAV: cleanout/rinsate costs are entirely avoided; the sprayer never
  carries a hygiene liability.
- Evidence class: **source-verified**.
- Exact fix: create the hygiene seam at opening for every owned sprayer, or
  auto-register on first spray binding, and refuse spray completion (with
  `enablingTool: 'manage_sprayer register'`) when the resolved spray implement
  is not registered.
- Regressions:
  - Negative: complete a spray without registering -> expect a coded refusal
    or an automatic residue record; assert `machines[sprayer]` exists.
  - Positive: a registered sprayer behaves exactly as today.

## Medium

### F-03-01 - Medium - Pesticide storage shelf life is truncated at the crop-year boundary

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide`
  (`expiryYearIndex: clock.yearIndex`,
  `expiryDay: Math.min(365, clock.day + Math.max(1, Math.floor(shelfLifeDays)))`).
- Caller chain: `manage_sprayer action=inventory` -> record ->
  `storageEfficacyFactor` (reads `expiryYearIndex * 365 + expiryDay`).
- Before/after: product stored on day 300 with a 365-day shelf life is stamped
  to expire on day 365 (65 days later); the intended expiry is day 300 of the
  next crop year.
- Ledger/NAV: efficacy decays to the 0.5 floor early, so later sprays lose
  efficacy without the storage time actually elapsing.
- Evidence class: **source-verified**; prior finding, still open.
- Exact fix: compute the expiry with the absolute-day helper
  (`addDays(clock.yearIndex, clock.day, shelfLifeDays)`) and store both rolled
  fields.
- Regressions:
  - Negative: store on day 300 with a 365-day life, advance to day 10 next
    year, assert `storageEfficacyFactor` is still 1.
  - Positive: store on day 10 with a 5-day life, advance 6 days, assert the
    factor has decayed.

### F-03-02 - Medium - Pollinator notices are not deduped and the apiary id is unvalidated

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`
  (`POLL-<year>-<day>-<field>-<notices.length>`, line 785; apiary id never
  checked against `state.apiary`).
- Caller chain: `manage_sprayer action=notify` -> `pollinatorNoticeActive` at
  spray completion and in `bees.ts` (lines 1191-1239, 1745-1765).
- Before/after: two notices for the same field/day are stored twice; a notice
  can name a nonexistent apiary. Id recycling from list length is refuted in
  current source because records are never pruned (the cap refuses instead),
  so the id stays unique within a run even though it is derived from length.
- Ledger/NAV: no direct; notice coverage is double-counted and an invalid
  apiary is recorded.
- Evidence class: **source-verified**; prior finding, remainder still open.
- Exact fix: dedupe one notice per field/day (or allocate a persisted
  high-water id), and validate `apiaryId` against `state.apiary` (or permit an
  explicit "all beekeepers" sentinel).
- Regressions:
  - Negative: notify the same field twice in one day -> one record.
  - Positive: notify on a second day -> a distinct id; unknown apiary ->
    `UNKNOWN_ID`.

### F-03-07 - Medium - `registerSprayer` silently drops `boomSpills` and `contaminationByMachine`

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`
  (lines 215-225: `withHygiene` writes `machines`, `rinsate`, `notices`,
  `storage`, `contaminationByField` only).
- Caller chain: `manage_sprayer action=register` for a second machine.
- Before/after: seam holds machine `S1` with
  `contaminationByMachine = {S1: {F1: 0.14}}` and an uncontained
  `boomSpills` record. Registering `S2` rewrites the seam and both fields are
  lost; the uncontained-spill alert disappears and the per-machine debit can no
  longer be isolated or cleaned.
- Ledger/NAV: no posting; lost contamination history weakens later efficacy
  attribution.
- Evidence class: **source-verified**.
- Exact fix: build the next seam as `{...current, machines: [...machines,
  record]}` (preserving every optional field), or explicitly carry
  `boomSpills` and `contaminationByMachine`.
- Regressions:
  - Negative: register a second machine and assert `S1`'s per-machine
    contamination and boom-spill records are unchanged.
  - Positive: first registration still creates a default seam with empty maps.

### F-03-08 - Medium - Boom-spill writer/containment have no caller, so the high-severity alert cannot fire

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill`
  (454), `#containBoomSpill` (486), `#boomSpillContained` (518),
  `#sprayerHygieneAlerts` (951-960).
- Caller chain: none. `manage_sprayer` has no boom-spill action and no engine
  path records one.
- Before/after: a fresh run can never have a boom spill; the `high` alert is
  unreachable; no containment cost is ever posted.
- Ledger/NAV: containment/cleanup cash for boom spills never occurs.
- Evidence class: **source-verified**.
- Exact fix: record a boom spill from a real event (boom structural break or
  implement-break spill at spray completion), expose
  `manage_sprayer action=contain_boom_spill`, price containment, and gate the
  next spray on `boomSpillContained`.
- Regressions:
  - Negative: force a boom break -> record appears, alert is high,
    containment charges once, a second contain returns `ALREADY_CONTAINED`.
  - Positive: no break -> no record and no charge.

### F-03-09 - Medium - `recordMachineSpill`/`containMachineSpill` have no caller; the Night spill settlement is unreachable

- File/symbol: `src/farmbench/engine/machinery.ts#recordMachineSpill` (2346),
  `#containMachineSpill` (2377), `#cleanMachineSpill` (2383);
  `src/farmbench/engine/machinery-system.ts#settleMachineSpills` (2005).
- Caller chain: none writes `machine.spill`. The public generic
  `record_spill`/`contain_spill` tools write `extendedSystems.waste.spills`,
  a different seam, so the machine-spill notice, cleanup quote, dairy product
  spill and soil/water spread never run.
- Before/after: `machine.spill` is never set; `settleMachineSpills` maps over
  nothing; `createDairyProductSpill` receives no source.
- Ledger/NAV: cleanup and contamination costs never post.
- Evidence class: **source-verified**.
- Exact fix: record a machine spill from a hydraulic/fuel breakdown (bounded litres from condition/kind) inside the machinery breakdown branch, expose contain/clean through `repair_machine` or `operations`, and let the existing settlement run.
- Regressions:
  - Negative: force a hydraulic breakdown -> `spill` exists with bounded
    litres, cleanup quote posts once, `spreadFieldId`/`workerExposed` stamped,
    a second settlement is idempotent.
  - Positive: a clean repair -> no spill and no cleanup posting.

### F-03-10 - Medium - "Annual" label-rate caps never reset across crop years

- File/symbol: `src/farmbench/engine/crop-operations.ts` lines 990, 1121-1125
  (`sprayRateByProduct` is only ever incremented);
  `src/farmbench/tools/work-order-label-checks.ts` lines 155-156, 392-393,
  459-460 (read as `annualAppliedLbPerAcre`).
- Caller chain: every spray booking reads the lifetime map into
  `checkApplicationLabel`'s `ANNUAL_RATE` check.
- Before/after: year 0 applies 3 L/ac of a product with a 5 L/ac annual max.
  In year 1, a legal 2.5 L/ac application sees 3 + 2.5 > 5 and is refused
  `ANNUAL_RATE`. Over several years the field can never use the product again.
- Ledger/NAV: blocks legal protection spending; yield risk rises.
- Evidence class: **source-verified**.
- Exact fix: scope the counter by crop year (e.g.
  `sprayRateByProductYear: {[productId]: {yearIndex, rate}}`) or reset the map
  on the year rollover, and keep zone-level counters consistent.
- Regressions:
  - Negative: exceed the cap inside one year -> still refused.
  - Positive: the same product at a legal rate the next year -> allowed;
    assert the counter is zero for the new year.

### F-03-11 - Medium - Over-application beyond the booked reservation consumes free product

- File/symbol: `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`
  (lines 893-909 compute applied L; 910-942 consume inventory and never check
  `remaining`).
- Caller chain: booking reserves the nominal rate; completion applies
  `rate * (1 + overapply)`.
- Before/after: booked 100 L and the farm holds exactly 100 L. Calibration is
  overdue, so 122.5 L is applied: the loop takes 100 L, `remaining` stays
  22.5 L, and no refusal, cash charge or payable is created. Crop effects
  (damage, carryover, resistance) use 122.5 L.
- Ledger/NAV: `crop_protection` is understated by the value of 22.5 L;
  inventory is not negative and no liability offsets it.
- Evidence class: **source-verified**.
- Exact fix: after the loop, if `remaining > 1e-9`, either refuse completion
  with a shortage code and keep the order paused, or post a supplementary
  input purchase (cash or `payables`) at the catalog/unit value so product use
  reconciles exactly.
- Regressions:
  - Negative: reserve exactly the nominal amount, apply with overapply ->
    expect a payable/cash charge for the shortfall or a refusal, and assert
    the `crop_protection` debit equals the full applied L value.
  - Positive: sufficient inventory -> the existing single posting is
    unchanged.

### F-03-12 - Medium - Over-application stamp is written after settlement for single-tick completions

- File/symbol: `src/farmbench/engine/systems.ts#createStandardSystems` orders
  scheduler before machinery (lines 134-148); `machinery-system.ts#applyCalibrationConsequences`
  (line 665; stamp at 1257-1311); `crop-operations.ts` lines 889-909 read
  `effectData.overapplyPct`, with a fallback that only fires when
  `boundMachine.calibrationDays !== undefined`.
- Caller chain: scheduler completion -> `applySprayWorkOrder` -> later in the
  same tick machinery stamps the completed order.
- Before/after: an order that completes on its first progress tick settles at
  nominal rate; `overapplyPct` is stamped afterwards on an already-settled
  order. A never-calibrated sprayer has no `calibrationDays`, so the fallback
  does not fire either. The Night waste cash posting still happens. Multi-tick
  orders get the stamp one or more ticks before completion and are unaffected.
- Ledger/NAV: waste cash is charged, but the crop-state consequences
  (damage/carryover/resistance) are not applied for the same pass.
- Evidence class: **source-verified** (ordering from `systemNames`).
- Exact fix: derive the over-apply share directly in `applySprayWorkOrderCore`
  from `calibrationOverdue('sprayer', machine.calibrationDays?.['sprayer'],
  ordinal)` (missing stamp = overdue), instead of relying on a stamp written by
  a later system.
- Regressions:
  - Negative: a one-tick spray on a never-calibrated sprayer -> assert the
    settlement sees the 15% over-apply (spray damage/carryover reflect it).
  - Positive: a calibrated sprayer -> no uplift.

### F-03-13 - Medium - Hygiene record caps are run-lifetime and never pruned

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts` constants 31-35;
  refusals at 212-214 (machines), 714-716 (rinsate), 782-784 (notices),
  821-823 (storage).
- Caller chain: `manage_sprayer` actions append and never remove; notices are
  useless after the year rolls because `pollinatorNoticeActive` requires the
  same `yearIndex`.
- Before/after: after 24 rinsate disposals (or 24 storage records, or 12
  notices), every further action returns `RECORD_CAP_EXCEEDED` for the rest of
  the run; legal rinsate can no longer clear residue.
- Ledger/NAV: later cleanout (4,000c) is the only residue recovery, and the
  pollinator coordination benefit is lost.
- Evidence class: **source-verified**.
- Exact fix: prune FIFO per record type (as `boomSpills` already does with
  `.slice(-MAX)`) or archive settled records; drop notices older than
  `POLLINATOR_NOTICE_VALID_DAYS`; keep the ledger as the durable history.
- Regressions:
  - Negative: fill the cap, then perform one more action -> succeeds and the
    oldest record is dropped; ledger postings stay single.
  - Positive: a legal disposal still clears the named machine's residue.

### F-03-14 - Medium - Caller `requiredBufferM`/`zoneBufferM` can relax the product label setback

- File/symbol: `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`
  (lines 455-466, 531-537); `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks`
  (product label buffer replaced at 419-432).
- Caller chain: `spray_field` -> `createSprayWorkOrder` -> `sprayLegalContextWithBuffer`
  -> `checkStandardSprayBlocks` -> `checkApplicationLabel`.
- Before/after: label buffer 15 m, field 5 m from water. Default booking blocks
  `BUFFER`. With `requiredBufferM: 0` the product label's 15 m is replaced by
  0 and the pass books. At completion `applySprayDriftComplaints` uses the
  label buffer (no `effectData.bufferM`), so the same pass is judged against
  15 m for drift.
- Ledger/NAV: a legally blocked pass is booked and its costs settle.
- Evidence class: **source-verified**.
- Exact fix: clamp the override upward:
  `bufferM: Math.max(baseLabel.bufferM, callerBufferM)`, and echo any smaller
  caller value in `ignoredArgs`.
- Regressions:
  - Negative: caller 0 with label 15 and distance 5 -> still `BUFFER` block.
  - Positive: caller 25 with distance 20 -> blocks; caller 25 with distance 30
    -> passes.

### F-03-22 - Medium - Machine sale ignores sprayer residue/contamination and leaves the hygiene record behind

- File/symbol: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
  `sell_machine` handler (1466-1604);
  `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (78-99, removes
  only the machine).
- Caller chain: `sell_machine`/auction settlement -> `sellMachine`.
- Before/after: a sprayer with a residue stamp and `contaminationByMachine 0.2`
  sells at the same condition-based hammer as a clean one; the hygiene record
  (and its cap slot) stays after the machine is gone.
- Ledger/NAV: no residue discount; NAV gains the full proceeds.
- Evidence class: **source-verified**.
- Exact fix: price a residue/contamination discount into the sale quote (or
  refuse until `manage_sprayer clean`), refuse while a machine spill is
  uncontained, and remove/archive the hygiene record on sale.
- Regressions:
  - Negative: contaminated vs clean sprayer -> contaminated proceeds lower
    (or a refusal naming clean); assert the hygiene record is gone afterwards.
  - Positive: after cleanout, proceeds equal the clean quote.

## Low

### F-03-15 - Low - `cleanSprayer` charges 4,000c even when there is nothing to clean

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`
  (585-641).
- Caller chain: `manage_sprayer action=clean`.
- Before/after: a second clean on an already-clean machine moves no state but
  debits another 4,000c to `crop_protection`/`cash`.
- Ledger/NAV: repeat cash loss with no benefit.
- Evidence class: **source-verified**.
- Exact fix: if the machine has no residue and no per-machine contamination,
  return `{ok:false, code:'ALREADY_CLEAN'}` before posting.
- Regressions:
  - Negative: clean twice -> the second call leaves cash unchanged.
  - Positive: after a new spray, a clean charges exactly once.

### F-03-16 - Low - Rain wash-off helper is unused, so post-application rain never reduces efficacy

- File/symbol: `src/farmbench/engine/crop-interventions.ts#sprayRainWashoffFactor`
  (304-322); `#sprayCoverageEfficacy` accepts `washoffFactor` (235-251) but
  `crop-operations.ts` never passes it (1081-1087).
- Caller chain: none.
- Before/after: a spray followed by rain inside the rainfast window keeps full efficacy; only the booking-time rainfast label check exists.
- Ledger/NAV: overvalued spray benefit.
- Evidence class: **source-verified**.
- Exact fix: pass `sprayRainWashoffFactor({seed, fieldId, day, rainfastHours})`
  into `sprayCoverageEfficacy` at settlement.
- Regressions:
  - Negative: rain within the rainfast hours -> efficacy is lower than the dry case.
  - Positive: a dry window -> unchanged.

### F-03-17 - Low - Tank-mix antagonism helper is unused

- File/symbol: `src/farmbench/engine/application-constraints.ts#tankMixAntagonismEfficacyFactor`
  (1892-1894).
- Caller chain: none. Conflicts are refused at booking
  (`registry-work-orders.ts` lines 2143-2150), so a live spray cannot carry one; a persisted/legacy order could.
- Before/after: no efficacy debit is ever applied for a conflict that reaches settlement.
- Ledger/NAV: none.
- Evidence class: **source-verified**.
- Exact fix: apply the 0.7 factor at settlement when
  `firstTankMixConflict(effectData.productId, effectData.tankMixIds) !== null`,
  or delete the helper if the booking refusal is the only authority.
- Regressions:
  - Negative: an effect with a conflicting mix settles at 0.7x efficacy.
  - Positive: a compatible mix settles at 1x.

### F-03-18 - Low - Pollinator notice validity dies at the year boundary

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive`
  (863-879: requires `notice.yearIndex === clock.yearIndex`).
- Caller chain: spray completion (`crop-operations.ts` line 1072) and apiary
  settlement (`bees.ts`).
- Before/after: a notice filed on day 350 is inactive on day 5 of the next year although only 20 days old.
- Ledger/NAV: loses the 10% efficacy protection and bee fallout mitigation.
- Evidence class: **source-verified**.
- Exact fix: compare absolute ordinals only
  (`now - noticeOrdinal <= POLLINATOR_NOTICE_VALID_DAYS` with a non-negative
  age check).
- Regressions:
  - Negative: notice on day 350 -> active on day 5 next year.
  - Positive: 31 days old -> inactive.

### F-03-19 - Low - Strict label policy is the default, so the advertised "standard prices, still books" mode is unreachable

- File/symbol: `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy`
  (311-322 returns `true` when nothing is configured); no `labelPolicy` field
  exists anywhere in `src/farmbench/engine/run-config.ts` or the state it builds.
- Caller chain: `spray_field` -> `checkStandardSprayBlocks`/`checkZoneSprayBlocks`.
- Before/after: by default wind, rainfast, inversion, pollinator, max-rate and RUP cuts refuse with `LABEL_VIOLATION`; the `spray_field` description says standard mode prices these and still books. The caller cannot select standard: `sprayLegalContextWithBuffer` never maps `labelPolicy`, and only `strict: true` is read.
- Ledger/NAV: blocks legal-but-risky passes; no cost laundering.
- Evidence class: **source-verified**.
- Exact fix: default to `false` unless `runConfig.labelPolicy` or a caller `labelPolicy` explicitly says `strict`, and plumb `labelPolicy` through the legal context.
- Regressions:
  - Negative: default run with a high-wind pass books with a recorded violation instead of `LABEL_VIOLATION`.
  - Positive: `strictLabelMode: true` still blocks.

### F-03-20 - Low - Any delivered machine can be registered as a "sprayer"

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`
  (197-206 checks only existence and delivery).
- Caller chain: `manage_sprayer action=register`.
- Before/after: a combine or grain truck can be registered; hygiene residue and changeover then attach to non-spray equipment and consume the 12-machine cap.
- Ledger/NAV: no direct.
- Evidence class: **source-verified**.
- Exact fix: require the machine's catalog kind to be `sprayer` (or a spray-capable implement) before registering.
- Regressions:
  - Negative: register a combine -> `VALIDATION_ERROR`.
  - Positive: register `sprayer_pull_60ft` -> OK.

### F-03-21 - Low - Hygiene alerts and four spray notices carry no enabling tool

- File/symbol: `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts`
  (927-973); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
  (4406-4532); `src/farmbench/engine/observe-views.ts` (5091-5098 inference).
- Caller chain: observation fan-in.
- Before/after: `SPRAYER_UNCALIBRATED` resolves to `calibrate_equipment`, but residue/boom-spill/expired-storage alerts and the notices
  `EXPIRED_STOCK_APPLIED`, `REI_OVERRIDE_ILLNESS`, `SPRAY_DRIFT_COMPLAINT`
  and `MACHINE_FIRE` surface with no `enablingTool`; notices carry no severity.
- Ledger/NAV: none.
- Evidence class: **source-verified**.
- Exact fix: attach `enablingTool` to each hygiene alert (`manage_sprayer clean`,
  `manage_sprayer contain_boom_spill`, `manage_sprayer inventory`) and add the
  four notice codes to the map; add severity to notices.
- Regressions:
  - Negative: emit each alert/notice and assert
    `noticeEnablingTool(x).enablingTool` is defined and resolvable.
  - Positive: `SPRAYER_UNCALIBRATED` still resolves.
