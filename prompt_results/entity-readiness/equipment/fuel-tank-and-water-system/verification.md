# Verification — `fuel_tank` / `water_system` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Tank 2000 L/80/300000¢; water 1 farmstead/70/500000¢ distinct | `scenario.ts:111,119`; `storage-state.ts#StructureState` | source-verified | PASS |
| Diesel quote tiers + premium | `fuel-pricing.ts`; `machinery.ts#dieselQuoteCentsPerL:1152` (`observe.ts:229`) | source-verified | PASS |
| Dated delivery + reserve | `machinery-logistics.ts#scheduleFuelDelivery:888,762,1019`, `nextMorning:833`; `machinery.ts#FUEL_TANK_RESERVE_L:1121,1232` | source-verified | PASS (resolved) |
| Tank burn from persisted tank | `machinery.ts#machineFuelBurnL:1280`; `machinery-system.ts:352,745` | source-verified | PASS |
| Water status + freeze | `water-operations.ts#waterSystemStatus:201`; `livestock-reserves.ts#waterFreezeFraction:100`; `grazing.ts:382,408,471` | source-verified | PASS (FW-02/03) |
| Storm / flood | `infrastructure-assets.ts#applyStructureWeatherDamage:1001`, `#protectAssetsFromFlood:1320` | source-verified | PASS |
| Repair / structure tools exposed | `machinery-repair.ts:44,424,572`; `registry/machinery.ts:1547` | source-verified | PASS (FW-04 alias) |
| Resale / auction | `machinery.ts:400,477,1503,1560` | source-verified | PASS (FW-05 basis) |
| Invariants / ledger / scoring / observation | `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts`, `observe.ts#buildObservation` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only, not proof of today's runtime.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no utility profitability claim; no runtime second-year price/freeze/condition measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **`scheduleFuelDelivery` present** — `machinery-logistics.ts:888` with callers `:762,1019`; stale "symbol absent" finding removed.
2. **`dieselQuoteCentsPerL` live** — `machinery.ts:1152` with callers.
3. **5 L reserve enforced** — `machinery.ts:1121,1232` with scheduler gating.

## Still-open claims (re-verified, not inherited)
FW-02 (status seam), FW-03 (freeze authority location), FW-04 (repair alias), FW-05 (cash basis) reproduce against current source.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153` (refuel quote authority)
- `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L` (reserve authority)
- Resolved-symbol check: `src/farmbench/engine/machinery.ts#scheduleFuelDelivery / #dieselQuoteCentsPerL / #FUEL_TANK_RESERVE_L = 5 all have live callers`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
