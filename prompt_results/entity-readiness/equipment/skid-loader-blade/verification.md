# Verification — `skid_loader_blade` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Distinct T1 construct catalog entry, 0-day lead, prices | `equipment.json:466-491` | source-verified | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | PASS |
| New/used/lease acquisition, used mint 58/2000 h | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | PASS |
| Configure switch constants | `machinery.ts:634,639` | source-verified | PASS |
| Configure-before-bind gate | `machinery-configure.ts:147-165` | source-verified | PARTIAL (BLF-02) |
| Construct order changes condition, idempotent | `infrastructure-assets.ts#applyStructureConstruction:1190,1221,1254` | source-verified | PASS |
| Wear / grounded / cold helpers | `machinery.ts:232,266` | source-verified | PASS |
| Fuel attribution / rate publication | `registry/machinery.ts:157,748`; `machinery-system.ts:101,599` | source-verified | PARTIAL (BLF-04) |
| Operation exposure vs framing | `equipment.json:483` (only `construct`) | source-verified | PARTIAL (BLF-05) |
| Resale / auction / lien / NAV | `machinery.ts:400,477,1560`; `scoring.ts` | source-verified | PASS |
| Invariants / ledger | `invariants.ts`, `ledger.ts` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (BLF-03) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no attachment profit claim; no runtime second-year hours/condition measurement; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. BLF-01 "construct gate unreachable" → false: attachment selectors present and enforced.
2. BLF-DOC "repair quote basis doc drift" → false: doc names both bases.

## Still-open claims (re-verified, not inherited)
BLF-02, BLF-03, BLF-04, BLF-05 reproduce against current source.

## Renewal verification

Renewed 2026-11-30. Exact source reads used for this trace (no live model provider, no `bun test`, no full check chain, no fixed-seed dispatcher run):

- `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER:141, #travelSpeedKphFor:664, #dieselQuoteCentsPerL:1153, #COLD_START_UPSET_PCT:1307, #AUCTION_RELIST_COST_CENTS:1438, #duplicateEquipmentAcquisition:601, equipmentCatalog workingWidthM:678`
- `src/farmbench/engine/machinery-system.ts:555/#applyMachineOdometer:1601, #MACHINE_LAY_UP_COST_CENTS:1596, #applyCalibrationConsequences, #applyCombineLoss, #layUpCoverActive`
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine:1117 (NO_COVERED_STORAGE/SHED_FAILED)`
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:877/904 (buy_machine recommendationId)`
- `src/farmbench/runner/dispatcher.ts:1580 -> src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (construct completion authority)
- `src/farmbench/engine/machinery.ts#checkMachineConfigure` (attachment gate authority)
- Resolved-symbol check: `start_work_order admits attachment selectors; src/farmbench/engine/machinery.ts#checkMachineConfigure + machine-capability.ts enforce the construct gate`

No runtime provider or full season suite was run; all open findings above are source-verified symbol/behavior claims, not runtime-probed outcomes.
