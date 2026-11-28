# Stage 1 — Identity, catalog and acquisition (grain truck + trailer)

At least one applicable gate is incomplete; see the findings below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Catalog identity / operations | source-verified | `catalog/data/equipment.json` loads `grain_truck_25t` (`Grain truck + trailer (25 short tons)`) once as a `truck`/T1 with 25-short-ton payload, `haul`/`unload_grain`/`transport_machine`, 7-day lead, 0.35 L/km and 300 L tank; prices 4,000,000/2,100,000/90,000. `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (`:8-30`) admits all three operations; `parseEquipmentCatalog` (`:177`) and `validateMachine` (`:213`) accept the row. |
| Acquisition handler | source-verified | `engine/equipment-acquisition.ts#buyMachine` (`:53`) / `sellMachine` (`:83`) / `leaseMachineCostCents` (`:107`) price and date the order; `tools/registry/machinery.ts#buyMachine` (`:876+`) mints used at `USED_MACHINE_CONDITION=58` / 2,000 h (`engine/machinery.ts:512`). |
| Starting fleet | source-verified | For `grain_truck_25t`, `catalog/data/equipment.json` `starting_fleet` stamps condition 60 / 6,500 h / 2,200,000¢; `get_machinery_status` publishes `catalogResaleAnchorCents` (`machinery.ts:854-857`). |
| Status readback | source-verified | `tools/registry/machinery.ts#get_machinery_status` (`:706`) publishes condition, engineHours, odometer, `payloadTons`, `inFuelRegime` and `catalogResaleAnchorCents`. |
| Defect | source-verified | `loaderFuelStamp` (`machinery.ts:159-174`) and the irrigation stamp (`:1265-1276`) skip trucks with `fuel_capacity_l>0` — a bought truck has no tank (finding `truck-tank`); `configure`/`installedOptions` are not published (`config-obs`). |

## Complete trace

- **Exposed** — Exactly one registry entry; correct domain/phase; provider-visible schema; no shadow registration was found in `src/farmbench/tools/registry/**`.
- **Reachable** — `availableToolsForState` + active-domain/opening-state gates admit a correctly configured agent; prerequisites are state/catalog-derived, not caller-supplied.
- **Executed** — `TOOL_REGISTRY` → `invokeTool` → handler → engine mutation → scheduler/Night system was located in source; no dispatcher run was probed.
- **Effective** — Dependent reads and ledger/scoring consume the persisted seam, not a caller label.
- **Observable** — Status/observation/rejection codes disclose the seam and name the next enabling tool where the source does so.
- **Settled** — `postLedgerEntry` / NAV / `assertStateInvariants` / `scoreFarmRun` consume the same persisted state; no double-post path found in source.
- **Repeatable** — A second cycle is supported by the persisted clocks; guard paths fail non-destructively in source. Economic repeatability is not probed.

## Stage-specific symbols

Exact symbols for this stage are named in the evidence matrix above; each was read directly from current `src/farmbench/**`.

## Findings carried by this stage

- **truck-tank** (Medium) — A newly bought truck is not stamped with its published 300 L tank. Full fix and regressions in `findings-and-fixes.md`.
- **config-obs** (Medium) — Configured state is written but not published by `get_machinery_status`. Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Partially functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
