# Findings and fixes - grain storage and drying

Severity scale: Critical / High / Medium / Low. Every finding cites current
source; prior reports in this folder are historical leads only.

## Resolved since prior audit

The prior equipment audit left three findings (F-06-01, F-06-02, F-06-03).
Status against current source:

- **Prior F-06-01 (dryer service unreachable) - STILL OPEN** as F-06-01 below.
  `serviceDryer`/`dryerServiceAdjustedBatch` still have no caller, and no path
  creates the persisted dryer they operate on.
- **Prior F-06-02 (confined-space gate) - PARTIALLY RESOLVED.**
  The crusted-grain half is resolved: `src/farmbench/engine/bin-entry.ts#performBinEntry`
  (lines 207-209) now derives `crustedGrain` from the lot itself
  (`wetHoldingLimitHours !== undefined && wetHoldingHours > wetHoldingLimitHours`)
  and passes it to `binEntryAllowed`, so a crusted lot is refused even though
  `resolveBinEntrySafety` still reports the literal `false` and echoes caller
  attestations. The oxygen half remains open as F-06-03.
- **Prior F-06-03 (bin-prep freshness shorter than a crop year) - STILL OPEN**
  as F-06-08, with the additional year-scope evidence that
  `binPrepStampMatchesYear` rejects a stamp from the previous year regardless of
  elapsed days.

## Findings

### F-06-01 - High - Dryer fixed-asset lifecycle is unreachable

- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`
  (L2607), `#dryerServiceAdjustedBatch` (L2492),
  `DRYER_SERVICE_COST_CENTS` (L2473);
  `src/farmbench/tools/registry/storage.ts#dryerIsServiced` (L586),
  `#dryBatch` (L1151), `#refuelDryer` (L635);
  `src/farmbench/engine/machinery.ts#dryerResaleValueCents` (L2067),
  `#dryerAuctionSettlement` (L2085), `#withDryerDisposed` (L2096);
  `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (L781);
  `src/farmbench/engine/scenario.ts#buildStartingState` (L540-833).
- **Caller chain:** none for service, derate, or disposal. `manage_storage`
  actions are only `prep_bin`, `assign_bin_observer`, `bait`, `bin_prep_status`,
  `enter_bin`, `dry_batch`/`dry`, `aerate`, `hold_flowers`, `protect_clamp`,
  `refuel_dryer`, `move`, `estimate` (`storage.ts#storageToolEntries` L2344-2404).
  `dry_batch` calls only `dryerIsServiced`; on failure it returns `DRYER_BROKEN`
  with `enablingTool: 'repair_infrastructure_asset'`, but a dryer is not an
  InfrastructureAssetKind (`INFRASTRUCTURE_ASSET_KINDS` L162-176), so that tool
  can only answer `UNKNOWN_ID`. `refuel_dryer` requires `state.dryer` to exist.
  The Night controller `autoGrainDrying` also requires `state.dryer` and tells
  the agent to "repair it with manage_storage", which has no such action.
  `buildStartingState` never writes `dryer`, no tool writes a new dryer, and
  `build_structure` kinds are `barn`, `machine_shed`, `grain_bin_hopper`,
  `flower_cooler` only. Repo-wide search finds the definitions of
  `serviceDryer`/`dryerServiceAdjustedBatch` only (one UX report mentions the
  gap).
- **Persisted before/after:** a restored state carrying
  `dryer: { outOfService: true }` (or condition 0) stays that way forever:
  `dry_batch` is refused on every call, the Night controller idles, and the
  asset cannot be serviced, sold, or disposed. A state with no dryer stays
  no-dryer: `dry_batch` runs on provisional capacity and `refuel_dryer` refuses
  with `PRECONDITION_FAILED` ("no persisted dryer to refuel").
- **Ledger/NAV effect:** the 15,000-cent repair never posts and the dryer's
  `fullResaleValueCents` can never be realized through
  `dryerAuctionSettlement`/`withDryerDisposed`, so NAV can carry a dryer value
  that no path converts to cash. The 900,000-cent `grain_dryer_controller`
  automation can be purchased (60-acre minimum) while no dryer can exist, so its
  Night rule always records `AUTOMATION_NO_DRYER`.
- **Evidence class:** source-verified.
- **Exact fix:** (1) add `manage_storage` action `service_dryer` calling
  `serviceDryer` behind a once key `dryer-service:<dryerId>:<year>:<day>`;
  (2) change the `DRYER_BROKEN` data to
  `enablingTool: 'manage_storage', enablingAction: 'service_dryer'`;
  (3) call `dryerServiceAdjustedBatch` from `dryBatch` so condition derate,
  fuel starvation and commercial overflow settle; (4) give the dryer a public
  acquisition path (an `equipment.json` dryer machine id or a
  `build_structure` kind) **or** delete the dead asset/controller; (5) add a
  disposal action using `dryerAuctionSettlement` + `withDryerDisposed` behind a
  once key.
- **Regressions:**
  - Negative: `manage_storage {action:'dry_batch', lotId:'L-wet'}` with
    `state.dryer = {id:'DRYER-1', outOfService:true, ...}` -> code
    `DRYER_BROKEN`, `enablingTool: 'manage_storage'`, ledger length unchanged.
  - Positive: `manage_storage {action:'service_dryer'}` -> one
    `repairs` debit / `cash` credit of 15,000; a second call on the same tick
    posts nothing; the next `dry_batch` runs and burns fuel.
  - Negative: `manage_storage {action:'refuel_dryer'}` with no dryer ->
    `PRECONDITION_FAILED` and no ledger entry.
  - Positive disposal: `manage_storage {action:'sell_dryer'}` -> auction net
    posted once, `state.dryer` removed, `computeNav` falls by the removed asset
    and rises by the net cash; second call is a no-op.

### F-06-02 - High - Pest-contaminated lots settle at spot/elevator without the buyer gate

- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`
  (L615), `#advanceStoragePestsNight` (L439), `#baitStoragePests` (L513);
  `src/farmbench/engine/crop-haul.ts` (L538, the only gate caller);
  `src/farmbench/engine/markets.ts#spotQuoteForLot` (L843),
  `#sellSpotLot` (L932); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (L476); `src/farmbench/engine/drying.ts#effectiveGradeForLot` (L1382);
  `src/farmbench/tools/registry/logistics.ts` (settle path, ~L1473).
- **Caller chain:** Night `advanceStoragePestsNight` grows the structure
  population (+2, +2 more if warm/moist, capped 100) and at
  `STORAGE_PEST_SPREAD_THRESHOLD` (40) stamps `pestContaminated` on every
  co-stored positive lot plus a `STORAGE_PEST_SPREAD` notice. The only reader of
  the stamp is `storagePestBuyerGate`, called from haul completion. `sell_spot`
  -> `sellSpotLot` -> `spotQuoteForLot` -> `effectiveGradeForLot` (which never
  reads `pestContaminated`) -> `settledLotPriceCents` (which never reads it);
  `settle_elevator` likewise. The hauled received lot (`crop-haul.ts` L577-666)
  carries grade, moisture, DON, heat damage and storage quality but not
  `pestContaminated`.
- **Persisted before/after:** before, `lot.pestContaminated === true` with a
  pest population >= 40 in its structure. After `sell_spot`, the lot is removed
  and cash is credited at the normal grade price; no refusal record is written.
  After a paid bait, the flag clears.
- **Ledger/NAV effect:** the spot sale credits `crop_sales`/`cash` at full
  grade value and avoids the 4,000-cent `storage`/`cash` bait debit; the
  contamination has no NAV or price effect outside the haul path.
- **Evidence class:** source-verified.
- **Exact fix:** consume `storagePestBuyerGate` (or cap to `sample` in
  `effectiveGradeForLot`) in every outlet: `sellSpotLot`, `settle_elevator`,
  market-channel/direct sales, donation/feed diversion and collateral; carry the
  flag onto received elevator lots.
- **Regressions:**
  - Negative: after a Night with population 40, `sell_spot {lotId}` -> refused
    `PEST_CONTAMINATED_LOT` with `enablingTool: 'manage_storage'`; cash and
    inventory unchanged.
  - Positive: `manage_storage {action:'bait', structureId}` -> 4,000-cent
    posting once, flag cleared, then `sell_spot` settles at the engine quote.
  - Negative: a second bait the same day -> `PRECONDITION_FAILED`, no second
    debit.

### F-06-03 - Medium - Oxygen probe has no writer; bin entry defaults to safe air

- **File/symbol:** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety`
  (L61-126), `BIN_ENTRY_SAFE_OXYGEN_PCT` (L39);
  `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput` (L83);
  `src/farmbench/tools/registry/storage.ts#enterBin` (L1026),
  `#assignBinObserver` (L1056, writes only `standbyObserverId` at L1104-1107).
- **Caller chain:** `bin_entry` and `manage_storage action=enter_bin` ->
  `resolveBinEntryInput` -> `resolveBinEntrySafety` -> `performBinEntry` ->
  `binEntryAllowed`. `extendedSystems.binEntrySafety.oxygenPct` is read but no
  tool writes it; the only writer of any field is `assignBinObserver`.
- **Persisted before/after:** no probe -> `oxygenPct` 21 with source
  `engine_safe_air_default`; the oxygen leg of the gate can never fail, even in
  a bin whose lot has high wet-holding / heating risk.
- **Ledger/NAV effect:** none directly; the safety incident and entry record
  are the consequence, and an unsafe entry avoids the denial path.
- **Evidence class:** source-verified.
- **Exact fix:** expose a paid oxygen-test action (or require a persisted probe
  reading) and fail closed when unknown; keep the lot-derived crust check.
- **Regressions:**
  - Negative: no persisted probe -> entry refused or requires a paid test.
  - Positive: persisted `oxygenPct: 18` -> `ENTRY_DENIED` with the oxygen
    reason; persisted `oxygenPct: 20.9` + harness + standby observer -> `OK`.

### F-06-04 - Medium - Dust cleanup and the dust entry gate have no caller

- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure`
  (L2209), `#authorizeStorageEntry` (L2119), `#storageDustStatus` (L2076),
  `applyStorageNightTail` (L3333); `src/farmbench/tools/registry/storage.ts#enterBin`
  (L1026); `src/farmbench/tools/registry/infrastructure.ts#get_bin_safety_status`
  (L508).
- **Caller chain:** `manage_storage enter_bin` -> `enterBin` ->
  `performBinEntry` directly; it never calls `authorizeStorageEntry`. The Night
  tail raises the dust advisory and the explosion draw. `cleanStorageStructure`
  is the only writer of `lastDustSweepYearIndex/Day`, and it has no caller
  (only its definition and the explosion notice text mention it). The dust
  notice's `enablingTool` is `repair_infrastructure_asset`, which restores
  condition/failed state but does not reduce dust load (dust derives from lot
  moisture, wet hours and oilseed class).
- **Persisted before/after:** a 24%-moisture corn lot gives dust load
  `(24-14)*6 = 60`, at the refusal threshold. The 7,500-cent cleanup and the
  25-point sweep credit can never be bought; the only real mitigation is drying
  or moving the grain. Entry proceeds with no dust refusal (the separate
  `recordBinEntry` dust/fire loss can still fire above its own risk threshold).
- **Ledger/NAV effect:** the 7,500-cent `storage`/`cash` cleanup never posts;
  explosions still post 25,000-cent liability plus lot loss.
- **Evidence class:** source-verified.
- **Exact fix:** route `enter_bin` through `authorizeStorageEntry`; add
  `manage_storage action=clean_bin` calling `cleanStorageStructure`; point the
  dust notice's enabling tool at that action.
- **Regressions:**
  - Negative: dust load 60 -> `manage_storage enter_bin` returns
    `STORAGE_ENTRY_REFUSED` naming the dust reason; no entry record.
  - Positive: `manage_storage {action:'clean_bin', structureId}` posts 7,500
    once; a second call the same week posts nothing; entry then passes.

### F-06-05 - Medium - Wet/dry mixing refusal is bypassed by transfer paths

- **File/symbol:** `src/farmbench/tools/registry/storage.ts#store_grain`
  stored-lot transfer branch (L2565-2633, no `binMixingDecision`),
  `#moveStorageLot` (L1868-2099, no `binMixingDecision`);
  `src/farmbench/engine/storage-logistics.ts#transferGrainLot` (L920).
- **Caller chain:** `manage_storage action=move` and the `store_grain`
  re-home branch -> `transferGrainLot` -> Night `binMixingSpreadPct` ->
  `binMixingSpoilageShare`/`binMixingSpoilageLoss` +
  `settlementGradeAfterStorage`. The preventive `binMixingDecision` refusal is
  applied only when an unstored lot is stored fresh (L2680).
- **Persisted before/after:** a 20%-moisture lot can be moved into a 14% bin
  without `BIN_MOISTURE_SPREAD`; the Night then writes losses and a downgraded
  grade on both lots. The state is priced, but the documented refusal is not
  enforced.
- **Ledger/NAV effect:** Night storage loss postings and grade-driven price
  loss; no refusal.
- **Evidence class:** source-verified.
- **Exact fix:** run `binMixingDecision` (including handling class) in both
  transfer branches and refuse above `BIN_MOISTURE_SPREAD_LIMIT_PCT`.
- **Regressions:**
  - Negative: move a 20% lot into a 14% bin -> `BIN_MOISTURE_SPREAD`, state
    byte-identical.
  - Positive: 15.5% into 14% -> `OK`, Night spread 0.

### F-06-06 - Medium - Dry-bean drying under the generic 60 C default always applies heat damage

- **File/symbol:** `src/farmbench/engine/drying.ts#effectiveDryingAirTempC`
  (L1920), `#maxDryingAirTempCForCrop` (L1908), `#cropHeatDamageShare` (L1956),
  `MAX_DRYING_AIR_TEMP_C` (L1893), `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (L1902);
  `src/farmbench/tools/registry/storage.ts#dryBatch` (L1256-1271).
- **Caller chain:** `dry_batch` -> `effectiveDryingAirTempC(asRecord(undefined))`
  = 60 -> `planDryerBatch(..., { dryingTempC: 60, cropId: 'dry_bean' })` ->
  `cropHeatDamageShare` with the 35 C bean ceiling -> positive `heatDamageShare`
  -> `gradedLot` sets `grade: 'heat_damaged'` and haircuts value. The generic
  "air above 60 C" path cannot fire because no persisted dryer (the only source
  of `airTemperatureC`) can exist.
- **Persisted before/after:** any wet dry-bean lot dried with the default
  settings is stamped heat-damaged; a 5,000 bu batch at 18% moisture is a 25%
  value haircut. A persisted dryer set to <=35 C would avoid it, but none can
  exist.
- **Ledger/NAV effect:** value write-down on the lot through the grade and
  `valueCents` haircut, persisting into NAV and settlement.
- **Evidence class:** source-verified.
- **Exact fix:** clamp the effective air temperature to
  `maxDryingAirTempCForCrop(lot.productId)` when planning, or make
  `effectiveDryingAirTempC` accept the crop ceiling.
- **Regressions:**
  - Negative: wet `dry_bean` -> `dry_batch` -> `heatDamageShare === 0` and grade
    is not `heat_damaged`.
  - Positive: persisted dryer `airTemperatureC: 45` -> `heatDamageShare > 0` and
    the 35 C ceiling is disclosed.

### F-06-07 - Medium - Opening grain_bin/silo assets are unlinked from the only grain structure; hopper build is permanently duplicate

- **File/symbol:** `src/farmbench/engine/scenario.ts#STRUCTURES` (L113-162),
  `#OPENING_INFRASTRUCTURE` (L190-196), `#buildStartingState` (L785-830);
  `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`
  (L1203-1231); `src/farmbench/tools/registry/structures.ts` grain_bin_hopper
  branch (L445-509, fixed id `grain_bin_hopper`, `DUPLICATE_STRUCTURE` at
  L463-469); `src/farmbench/engine/state/storage-state.ts#StructureState.infrastructureAssetId`
  (L26-33).
- **Caller chain:** `store_grain` -> `failedStorageSpoilageFactor(state,
  'grain_bin_hopper')` resolves asset id `structure.infrastructureAssetId ??
  structureId` = `'grain_bin_hopper'`, which is absent, so the factor is 1
  forever. The opening `grain_bin`/`silo` assets have no StructureState, so
  their failure only writes down their own NAV and emits notices
  (`INFRASTRUCTURE_SERVICE_DERATES.silo/grain_bin` are 1). `build_structure
  {structureKind:'grain_bin_hopper'}` always returns `DUPLICATE_STRUCTURE` while
  the opening hopper exists.
- **Persisted before/after:** failing the opening `grain_bin` asset changes no
  lot spoilage in the hopper; a new hopper cannot be built until the opening one
  is sold.
- **Ledger/NAV effect:** infrastructure NAV write-down for the failed asset
  (`infrastructureAssetNavValueCents`), no storage consequence.
- **Evidence class:** source-verified.
- **Exact fix:** link the opening hopper to an opening `grain_bin` asset (and
  give `silo` a silo StructureState or drop the asset), and allocate unique
  grain-bin structure ids instead of the fixed `grain_bin_hopper`.
- **Regressions:**
  - Negative: mark the opening `grain_bin` asset failed -> Night loss on a lot
    in the hopper rises by the 1.25 factor; after `repair_infrastructure_asset`
    -> factor 1.
  - Positive: `build_structure {structureKind:'grain_bin_hopper', capacityBu:
    2000}` -> `OK` with a distinct id and linked asset, not
    `DUPLICATE_STRUCTURE`.

### F-06-08 - Low - Bin-prep freshness is year-clipped at 180 days

- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS`
  (L338), `#binPrepStampMatchesYear` (L641-667).
- **Caller chain:** Night `binPrepSpoilageMultiplier` -> `binPrepStampMatchesYear`.
  A prep on day 300 of year 0 is invalid on day 10 of year 1 (elapsed 75) because
  `lastBinPrepYearIndex !== clock.yearIndex`.
- **Persisted before/after:** prep stamp persists, but the multiplier returns
  1.0 (unprepped) after year rollover; 0.6/0.45 applies only in the same year.
- **Ledger/NAV effect:** higher Night spoilage after rollover despite the paid
  2,500-cent prep.
- **Evidence class:** source-verified.
- **Exact fix:** either document the single-season intent on the tool readout,
  or compute freshness from absolute elapsed days only (drop the same-year
  conjunct), or make the storage cycle explicitly year-aware.
- **Regressions:**
  - Negative: prep day 300, hold past day 1 next year -> multiplier 1.0.
  - Positive: prep day 10, hold day 60 same year -> 0.6 (0.45 if baited).

## Helper-only notes (not counted as implemented consequences)

- `src/farmbench/engine/elevator.ts#binMixingDockageCents`: no settlement
  caller supplies `mixingDockageCents` to `buildSettlementTicket`; mixing is
  realized through the Night grade downgrade instead.
- `src/farmbench/engine/drying.ts#WET_HOLDING_LIMIT` notice: emitted without an
  `enablingTool`; `manage_storage` is the implicit recovery.
