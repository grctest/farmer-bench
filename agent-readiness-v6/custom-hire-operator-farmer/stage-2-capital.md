# Stage 2 — Capital

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

buy_machine/lease_machine (M/A/E), refuel (M/A/E), schedule_maintenance (E), repair_machine (M/A/E), manage_shop (M/A/E, due/order/open/complete/status): acquisition lead times, financing, fuel reserves, parts/bay gates, downtime and Night service.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries + #shopToolEntries + src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | machine, shop and refuel entries with declared phases | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#buy_machine / #manage_shop / #refuel` | equipmentId, financed, used, partId/jobId and litres keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated validation schema; dry_run accepted in machinery domain | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts#buy_machine / #lease_machine` | catalog-derived acquisition cost and financing | source-verified |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine / #leaseMachineCostCents` | fleet state mutation with condition and value basis | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | Night wear, cold starts, breakdown rolls and repair readiness | source-verified |
| Persisted state / invariants | `src/farmbench/engine/machinery.ts#applyMachineWear / #machineGrounded` | condition/readyTick and capacity gating persisted | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | paused/grounded machines surface with recovery enabling tools | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | purchase/refuel/repair cash postings | source-verified |

## Positive path

A bought/leased machine enters state.machinery with a stable full-condition value basis; refuel and shop repair post costs and set readyTick; capacityResourcesForState excludes grounded or undelivered machines.

## Negative / guard path

Unavailable cash or missing parts/bay returns a specific rejection; grounded machines are excluded from capacity until readyTick; cold-start and breakdown risk derive from persisted machine/weather state.

## Exact citations

- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
- `src/farmbench/engine/shop.ts#completeRepairJob`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
