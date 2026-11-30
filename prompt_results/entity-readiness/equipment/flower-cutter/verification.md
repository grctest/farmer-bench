# Verification — `flower_cutter` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Single catalog entry / scope / lead / prices | `equipment.json:741-766`; `equipment.ts#parseEquipmentCatalog:177` | source-verified | PASS (FC-02 premise stale) |
| `cut_flowers` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:29` | source-verified | PASS |
| `cut_flowers` schedulable / specialty | `scheduler/work-orders.ts:17-46`; `scheduler/index.ts:235-255` | source-verified | FAIL (FC-01) |
| No-combine fallback / scope gate | `scheduler/machine-capability.ts:652-695`; `application-constraints.ts:1298` | source-verified | PASS (resolved) |
| Crew / per-cut labour | `scheduler/capacity.ts:101-114`; `registry-work-order-harvest.ts` | source-verified | PARTIAL (FC-03) |
| Trafficability / weather gates | `machinery.ts#applyMachineWear:232`, `#machineGrounded` | source-verified | PASS |
| Calibration grade consequence | `calibration.ts:45-58`; `machinery-system.ts:1118` | source-verified | PARTIAL (FC-04) |
| Capacity / buffers / refuel | `storage-logistics.ts#storageCapacityAvailable`; `machinery.ts#machineFuelBurnL:1280` | source-verified | PASS (FC-05 boundary) |
| Wear / service / breakdown | `machinery.ts:232,266`; `machinery-system.ts`, `machinery.ts:855` | source-verified | PASS |
| Repair bands / tool paths | `machinery-repair.ts#repairToolEntries:44` | source-verified | PASS |
| Lay-up / cold start | `machinery-system.ts#applyMachineLayUp`; `machinery.ts#coldStartFailureRisk` | source-verified | PASS |
| Cut booking / enterprise interaction | `crop-completion.ts`, `crop-operations.ts`, `flower-quality.ts` | source-verified | PASS |
| Resale / auction / NAV | `machinery.ts:400,477,1560`; `scoring.ts#computeNav` | source-verified | PASS |
| Ledger / invariant / observation / tick | `ledger.ts`, `invariants.ts`, `observe.ts#buildObservation`, `tick.ts#runTick` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (FC-06) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no cutter profitability claim; no runtime cut/grade measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **Catalog-entry absence premise** — `equipment.json:741-766` contains exactly one `flower_cutter` entry.
2. **No-combine fallback** — `machine-capability.ts:652-695` refuses grain headers and requires a flower-scoped cutter.
3. **Flower enterprise lifecycle** — repeat-cut crops, bunch inventory, grading and cold-holding decay present.

## Still-open claims (re-verified, not inherited)
FC-01 through FC-06 reproduce against current source; no gap was newly resolved beyond the three already-recorded items.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` (cooler asset basis)
- Resolved-symbol check: `src/farmbench/catalog/data/equipment.json has a single flower_cutter entry with [cut_flowers, sunflower_flowers] scope; src/farmbench/engine/crop-operations.ts crop-scope gate is live`
- Resolved-symbol check: `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS re-exported by infrastructure-service.ts`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
