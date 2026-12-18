# Findings and fixes - farm structures, fuel and energy

Evidence classes: **source-verified**, **committed-artifact**,
**runtime-probed** (none), **historical**. No Critical finding was verified;
the four High findings are either a live mis-settlement or a required asset
consequence with no live consumer.

## Resolved since prior audit

The prior equipment audit (historical, `prompt_results/.../12-...`) carried
three findings. None is resolved by current source; each is still open with
current evidence:

| Prior id | Status | Current evidence |
|---|---|---|
| F-12-01 two leak-litre authorities | **Still open** | `machinery-system.ts#applyYardTankLeak` draws with `machinery.ts#fuelTankLeakLitres`/`#applyFuelTankLeakReserve`; `fuel-pricing.ts#postFuelTankLeakCostOnce` prices `#fuelTankLeakSettlement` -> `#tankLeakLossLitres`. Both are live from the same Night call; no single authority was introduced. |
| F-12-02 one sandbag action protects every structure | **Still open** | `emergency-response.ts#applyPlaybookAssetEffect` line 268-276 maps every structure to `floodProtected: true`; line 257-266 does the same for machines; line 277-285 sets `coldStore: true` on every structure. |
| F-12-03 sub-litre weep disappears | **Still open** | `applyYardTankLeak` gates on `Math.floor(fuelTankLeakLitres(tank.condition))`; `applyFuelTankLeakReserve` rounds to whole litres. At condition 99 the real 0.02 L weep is dropped with no notice. |

The prior gate files claimed PASS on fuel-cleanup restore and on
"contaminated fuel refused at every outlet"; both claims are contradicted by
current source (F-12-01, F-12-06) and are superseded here.

## High

### F-12-01 - High - Two disagreeing litre authorities and an unposted restore

- **File/symbol:** `src/farmbench/engine/machinery-system.ts#applyYardTankLeak`
  (draw at lines 2181-2191; gate at 2172); `src/farmbench/engine/machinery.ts#fuelTankLeakLitres`
  (2263-2270), `#applyFuelTankLeakReserve` (2278-2289); `src/farmbench/engine/fuel-pricing.ts#tankLeakLossLitres`
  (189-196), `#fuelTankLeakSettlement` (221-234), `#postFuelTankLeakCostOnce` (262-308).
- **Caller chain:** `machinery-system.ts#createMachinerySystem` Night branch (line 681)
  -> `applyYardTankLeak` -> `applyFuelTankLeakReserve` (lot draw)
  -> `postFuelTankLeakCostOnce` -> `fuelTankLeakSettlement` -> `tankLeakLossLitres` (cash).
- **Persisted before/after:** condition 20, lot 1,000 L -> draw
  `round(1000 - 1.6) = 998` L (2 L removed) and a bill for
  `tankLeakLossLitres(20) = 40` L = 34,000c containment + 48,000c cleanup =
  82,000c. Condition 45: 1 L drawn, bill 0. Condition 0: 2 L drawn, bill
  164,000c. Condition 80: `floor(0.4) = 0`, no draw, no notice.
- **Ledger/NAV effect:** `repairs` debit + `fuel` debit / `cash` credit posts
  once per tank-year-day, but the inventory write-down is for a different
  quantity and `fuelTankLeakSettlement.restoredLitres` is never read anywhere
  (grep finds it only in `fuel-pricing.ts`). Cash and the asset describe
  different events; the documented "cleanup restores the leaked quantity"
  (`lat.md/machinery-labor.md` line 35) is not implemented.
- **Evidence class:** source-verified.
- **Fix:** make one function the litre authority (e.g. `tankLeakLossLitres`)
  and have both the draw and the settlement read it; apply `restoredLitres`
  back to the same lot (or delete the restore claim and price only the removed
  litres); round once at the boundary, never twice.
- **Regressions:**
  - Positive: condition 100 -> no draw, no posting, no notice.
  - Negative: condition 20 -> drawn litres = settlement.litresLost =
    restored litres, cash = (850+1,200) x that figure, and the lot after the
    Night equals the lot before minus drawn plus restored.

### F-12-04 - High - Opening hopper bin is not linked to the opening grain-bin asset

- **File/symbol:** `src/farmbench/engine/scenario.ts#STRUCTURES` and
  `#OPENING_INFRASTRUCTURE` (lines 113-162, 190-196); `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`
  (1203-1231); `src/farmbench/tools/registry/storage.ts#store_grain` (2435-2446);
  `src/farmbench/engine/market-system.ts` (line 631).
- **Caller chain:** Night grain shrink -> `failedStorageSpoilageFactor(next, structure.id)`;
  `store_grain` -> same helper. Opening hopper `grain_bin_hopper` has no
  `infrastructureAssetId`, so the helper falls back to `structureId` and looks
  for an asset named `grain_bin_hopper`; the opening asset is named `grain_bin`.
- **Persisted before/after:** `grain_bin` asset condition 70 -> failed
  (`failed: true`, condition -15) while the hopper's stored lots keep
  `prepMultiplier` 1 and `store_grain` continues to accept. No spoilage,
  refusal, grade aging or buyer discount from the opening bin failure.
- **Ledger/NAV effect:** `repair_infrastructure_asset grain_bin` charges
  `repairCostCents` in cash, but the repaired service is never consumed by any
  stored lot; the hopper's NAV is untouched by the failure.
- **Evidence class:** source-verified.
- **Fix:** stamp `infrastructureAssetId: 'grain_bin'` on the opening hopper
  (or give the opening asset the hopper's id), and add a startup/invariant check
  that every bushel structure resolves to a linked `grain_bin`/`silo` asset.
- **Regressions:**
  - Positive: healthy `grain_bin` -> `failedStorageSpoilageFactor(state, 'grain_bin_hopper') === 1`
    and `store_grain` succeeds.
  - Negative: failed `grain_bin` -> factor > 1, Night shrink rises, and
    `store_grain` returns `STRUCTURE_FAILED` with `repair_infrastructure_asset`.

### F-12-05 - High - `perimeter_fence` structure has no live consumer

- **File/symbol:** `src/farmbench/engine/scenario.ts#STRUCTURES` (lines 154-161)
  is the only writer/reader of the `perimeter_fence` structure. `predationRisk`
  (`src/farmbench/engine/predation.ts#predationRisk`, 373-439) reads herd
  controls, guardian herds, bedding and carcass hygiene, never the structure.
  Paddock moves use `housing.ts#isFenceDown` (paddock `fenceOk`), and theft uses
  `farm-security.ts#theftExposureFactor` over `InfrastructureAssetState`
  `fence`/`gate` rows - the opening scenario registers neither.
- **Caller chain:** none for the structure beyond generic wear/sale/repair
  (`structuresWearNight`, `sell_structure`, `repair_structure`).
- **Persisted before/after:** condition 60 -> 59.5 after one wear night;
  resale falls; no herd, predation, compliance or security field changes.
- **Ledger/NAV effect:** NAV resale only; a failed fence charges repair cash
  and returns no service.
- **Evidence class:** source-verified.
- **Fix:** either wire the fence condition into the predation/escape gate
  (e.g. a fence service factor in `predationRisk` and an escape/holding
  penalty) or remove it from `STRUCTURES`/NAV; if the infrastructure `fence`
  asset is the intended authority, register one at opening and document the
  duplicate as retired.
- **Regressions:**
  - Positive: fence condition 100 -> predation/escape baseline unchanged.
  - Negative: fence condition <= 20 -> `predationRisk` (or an escape gate)
    rises and a notice names `repair_structure`; repair restores the baseline.

### F-12-11 - High - Protected-cultivation benefits ignore structure condition

- **File/symbol:** `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`,
  `#frostBufferC`, `#protectedCoverAcres`; `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`,
  `#greenhouseDiseaseFactorForDay`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`.
- **Caller chain:** field read paths (`frostAdjustedForecastMinC`,
  protected yield in crop quality) and the greenhouse Night pass read
  `field.protectedStructure.kind` only; the `structures[]` row `PROTECTED-<year>-<n>`
  is never resolved.
- **Persisted before/after:** `PROTECTED-0-1` structure condition 0, resale 0,
  while the field keeps `protectedStructure.kind = 'greenhouse'`: yield
  multiplier 1.35, frost buffer +4 C, nightly climate energy and disease
  factors unchanged.
- **Ledger/NAV effect:** structure NAV is 0, but the protected-yield benefit
  still raises crop value; energy keeps posting against a destroyed asset.
- **Evidence class:** source-verified.
- **Fix:** resolve `extendedSystems.protectedStructures` by field id to the
  `structures[]` condition and scale/zero `protectedYieldFactor`, `frostBufferC`
  and the climate loop at/below `STRUCTURE_FAILED_CONDITION_PCT`; publish the
  condition in `get_protected_structure_status`.
- **Regressions:**
  - Positive: condition 100 -> 1.35x and +4 C as today.
  - Negative: condition 0 -> 1.0x, 0 C buffer, climate disabled with an alert
    naming `repair_structure`.

## Medium

### F-12-02 - Medium - Incident playbook effects are farm-wide and mostly permanent

- **File/symbol:** `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  (190-287), called by `#respondToIncident` (line 527).
- **Caller chain:** `respond_to_incident` -> `applyPlaybookAssetEffect`.
- **Persisted before/after:** one `flood.sandbag` (2,500c) sets
  `floodProtected: true` on every structure; one `flood.move_machinery`
  (3,500c) sets `floodSafe: true` on every machine; one
  `power_outage.check_cold_chain` (1,400c) sets `coldStore: true` on every
  structure. `coldStore` is never cleared, and it halves every future flood
  damage (`COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5`; protected cold store still
  pays half via `COLD_STORE_FLOOD_PROTECTION_FACTOR`). Flood flags are cleared
  after one exposure night; `coldStore` is not.
- **Ledger/NAV effect:** one small action permanently improves the physical
  risk profile of all structures, independent of the incident.
- **Evidence class:** source-verified.
- **Fix:** scope asset effects to explicit ids and price per asset; stamp
  `floodProtectedThroughDay`/`floodProtectedYearIndex` from the incident
  deadline; make `check_cold_chain` a bounded read/record instead of writing
  `coldStore`, and never write `coldStore` from a playbook.
- **Regressions:**
  - Positive: protect two named structures -> exactly those two are protected,
    for the incident horizon, and the next flood charges everyone else.
  - Negative: `check_cold_chain` leaves every structure byte-identical.

### F-12-06 - Medium - Fuel contamination is not reachable and the burn outlet skips the gate

- **File/symbol:** `src/farmbench/engine/machinery.ts#stampMachineFuelQuality`
  (2238-2254, no caller), `#fuelQualityUpliftPct` (2221-2230, read at
  `machinery-system.ts` 440/1010); `src/farmbench/engine/fuel-pricing.ts#fuelLotExitGate`
  (101-121), `#fuelLotOutletGate` (163-186), `#FUEL_LOT_EXIT_OUTLETS`
  (138-145); `src/farmbench/tools/registry/machinery-logistics.ts#consumeDiesel`
  (1430-1480) and the yard refuel path (991-1162).
- **Caller chain:** `refuel` -> `consumeDiesel` -> machine fuel; no gate.
  `fuelLotOutletGate` is called only by `market-channels.ts` (sale),
  `lender.ts` (collateral) and `insurance.ts` (insurance). No code writes
  `fuelContaminationPct` or `fuelQualityStamp` on a diesel lot, and opening
  diesel is clean summer.
- **Persisted before/after:** a pre-stamped contaminated lot can be drawn into a
  machine; the machine stamp is derived only from `persistedFuelGrade`
  (`winterDiesel`), so `fuelContaminationPct` stays absent and
  `fuelQualityUpliftPct` is always 0.
- **Ledger/NAV effect:** none from contamination; the uplift/wear/quote paths
  are dead inputs.
- **Evidence class:** source-verified.
- **Fix:** call `fuelLotExitGate(lot, { requireWinter })` before drawing in
  `refuel`, stamp the machine through `stampMachineFuelQuality` from the drawn
  lots, and add one live contamination producer (spill/incident or storage
  contamination) or mark the path dormant in docs and stop listing `burn` as a
  gated outlet.
- **Regressions:**
  - Positive: clean summer lot -> refuel succeeds, machine stamp 0.
  - Negative: contaminated lot -> `FUEL_CONTAMINATED`, no draw, no cash;
    winter request on a summer lot -> `FUEL_GRADE_MISMATCH`.

### F-12-10 - Medium - Grid outage does not reach cooling

- **File/symbol:** `src/farmbench/engine/livestock.ts` (line 419,
  `coolerFailure` from the `cooler_failure` event);
  `src/farmbench/engine/dairy-operations.ts#advanceTankTemperature` (203-247);
  `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerOperatingCostCents`
  / `#postFlowerCoolerOperatingCost`; `src/farmbench/engine/power-system.ts#powerAvailable`.
- **Caller chain:** livestock Night tick reads the event only; flower cooler
  Night posts operating cost; neither calls `powerAvailable`.
- **Persisted before/after:** `report_grid_outage days=5` with milk in the bulk
  tank or flowers in the cooler changes `power` but not tank temperature or
  cooler operation.
- **Ledger/NAV effect:** cooling energy keeps posting during an outage; no
  cooling loss, no dump, no generator benefit for cooling.
- **Evidence class:** source-verified.
- **Fix:** derive cooler failure/capacity from `powerAvailable(state)` (plus
  the existing event) in the dairy and flower-cooler Night paths so a usable
  generator restores cooling.
- **Regressions:**
  - Positive: outage with a usable generator -> cooling continues and tank
    stays <= 4 C.
  - Negative: outage without generator -> cooling stops, tank warms, dump
    notice fires; no outage -> unchanged.

### F-12-08 - Medium - Sale/rebuild lifecycle leaves linked assets behind

- **File/symbol:** `src/farmbench/tools/registry/structures.ts#structuresToolEntries`
  (`build_structure` kind enum: barn, machine_shed, grain_bin_hopper,
  flower_cooler), sale path (307-353); `src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure`
  (844-906), `#buildFlowerCoolerStructure` (578-642).
- **Caller chain:** `sell_structure` removes only the structure; rebuild ->
  `addInfrastructureAsset` duplicate (hopper) or `buildFlowerCoolerStructure`
  duplicate check (cooler).
- **Persisted before/after:** after selling a built hopper, asset
  `grain-bin-hopper` remains; rebuild throws `duplicate infrastructure asset`
  (hopper) or `duplicate structure flower_cooler` (cooler). `fuel_tank`,
  `water_system`, `perimeter_fence` have no build kind at all.
- **Ledger/NAV effect:** capital cannot be re-established for three opening
  kinds; a rebuild attempt can surface `HARNESS_ERROR` rather than a typed
  refusal.
- **Evidence class:** source-verified.
- **Fix:** on structure sale, retire or reuse the linked infrastructure asset;
  extend `STRUCTURE_BUILD_SPECS` (or explicitly document irreplaceability);
  return a typed code instead of throwing.
- **Regressions:**
  - Positive: sell hopper, rebuild -> one structure + one asset, one capital
    posting.
  - Negative: duplicate id still refused before any cash posts.

## Low

### F-12-03 - Low - Sub-litre tank weep is dropped

- **File/symbol:** `machinery-system.ts#applyYardTankLeak` (line 2172
  `Math.floor`); `machinery.ts#applyFuelTankLeakReserve` (line 2287
  `Math.round`).
- **Before/after:** condition 99 -> leak 0.02 -> floor 0 -> no draw and no
  notice; condition 49 -> leak 1.02 -> 1 L drawn from a rounded reserve.
- **Ledger/NAV effect:** none (silent loss omitted); it becomes material only
  through F-12-01.
- **Evidence class:** source-verified.
- **Fix:** carry fractional litres on the lot or persist a remainder per tank;
  drop the floor gate.
- **Regressions:** Positive: condition 100 stays exactly 0. Negative:
  condition 99 over 50 Nights accumulates 1 L.

### F-12-07 - Low - Flood-protection horizon stamps are never enforced

- **File/symbol:** `infrastructure-assets.ts#protectAssetsFromFlood`
  (1670-1735) writes `floodProtectedThroughDay`/`floodProtectedYearIndex`;
  `#applyFloodAssetExposure` (1742-1950) never reads them.
- **Before/after:** protection bought on day 10 for day 10 still protects a
  day-200 flood night; the stamp is cleared only by exposure.
- **Ledger/NAV effect:** one 25,000c (or free in-window) protection can cover
  an arbitrarily later flood.
- **Evidence class:** source-verified.
- **Fix:** expire protection in `applyFloodAssetExposure` when the clock is past
  the stamp, or remove the fields from the contract.
- **Regressions:** Positive: flood inside the horizon consumes protection with
  no damage. Negative: flood after the horizon charges damage and clears the
  stale stamp.

### F-12-09 - Low - Water-system service is binary at condition 0

- **File/symbol:** `src/farmbench/engine/water-operations.ts#waterSystemStatus`
  (269-316).
- **Before/after:** condition 1 supplies full reserve x freeze x pump; condition
  0 supplies 0. There is no condition-proportional derate.
- **Ledger/NAV effect:** a nearly destroyed water system serves as well as a
  new one until exactly 0.
- **Evidence class:** source-verified.
- **Fix:** multiply supply by a condition service factor (or route the
  `water_system` through an infrastructure asset with a published derate).
- **Regressions:** Positive: condition 100 -> full supply. Negative: condition
  20 -> supply below need and a notice naming `repair_structure`.

### F-12-12 - Low - Incident cap silently weakens later consequences

- **File/symbol:** `src/farmbench/engine/emergency-response.ts#MAX_INCIDENTS`
  (12), `#openIncident` (374-376); `src/farmbench/engine/events.ts` (1119-1128,
  1210-1223).
- **Before/after:** 12 retained incidents (contained ones are never pruned) ->
  `RECORD_CAP_EXCEEDED` -> event caller `continue`s -> no flood incident ->
  `applyFloodAssetExposure` (requires an open flood incident) does not charge.
- **Ledger/NAV effect:** later flood damage and unmitigated losses disappear.
- **Evidence class:** source-verified.
- **Fix:** archive/prune contained incidents, cap only open/escalated ones, or
  key exposure off the active flood event rather than an open incident.
- **Regressions:** Positive: 12 contained incidents then a flood -> incident
  opens and exposure charges. Negative: 12 open incidents stay bounded with an
  explicit notice and no crash.
