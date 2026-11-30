# Verification — `skid_loader_bucket` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Distinct T1 construct catalog entry, 0-day lead, prices | `equipment.json:439-464` | source-verified | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | PASS |
| New/used/lease acquisition, used mint 58/2000 h | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | PASS |
| Configure switch constants 0.5 h / 8 kph | `machinery.ts:634,639` | source-verified | PASS |
| Configure-before-bind gate | `machinery-configure.ts:147-165` | source-verified | PARTIAL (SLB-02) |
| Construct order changes structure condition, idempotent | `infrastructure-assets.ts#applyStructureConstruction:1190`, `:1221,1254` | source-verified | PASS |
| Wear / grounded / cold helpers | `machinery.ts#applyMachineWear:232`, `#breakdownHazard:266` | source-verified | PASS |
| Fuel attribution / effective rate publication | `registry/machinery.ts:157,748`; `machinery-system.ts:101,599` | source-verified | PARTIAL (SLB-04) |
| Observation | `registry/machinery.ts`, `observe.ts#buildObservation` | source-verified | PASS |
| Resale / auction / lien / NAV | `machinery.ts:400,477,1560`; `scoring.ts` | source-verified | PASS |
| Invariants / ledger | `invariants.ts#assertStateInvariants`, `ledger.ts` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (SLB-03) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no attachment profit claim; no runtime second-year hours/condition measurement; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. SLB-01 "construct gate unreachable from public tool" → false: attachment selectors present in `start_work_order` schema and enforced.
2. SLB-DOC "repair quote basis doc drift" → false: doc names both bases.

## Still-open claims (re-verified, not inherited)
SLB-02, SLB-03, SLB-04 reproduce against current source.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (construct completion authority)
- Resolved-symbol check: `attachment selectors reach the construct gate; repair basis cites the current symbol`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
