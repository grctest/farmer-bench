# Stage 1: Orientation — resilient-power automation farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Grid state, generator capacity/fuel, installed load, rule/asset condition, service deadlines and next enabling tools.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_power_status` (`tools/registry/operations.ts:996`), `get_automation_status`, `get_infrastructure_status`, `get_machinery_status` — all phase `'*'` | source-verified |
| Provider schema / fallback | Read-only ids registered | source-verified |
| Dispatcher validation | No mutation on status reads | source-verified |
| Handler | `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw` (`power-system.ts:117-156`) | source-verified |
| Engine mutation | None on reads | source-verified |
| Scheduler / Night caller | Night power pass advances outage/fuel state consumed by status | source-verified |
| Persisted state / invariants | Optional `extendedSystems.power` and `automationAssets`; `assertInfrastructureState` for condition | source-verified |
| Observation / alert | Low-reserve alert threshold `GENERATOR_LOW_RESERVE_NIGHTS=2`; `buildObservation` publishes enabling tools | source-verified |
| Ledger / NAV / scoring | No posting on reads | source-verified |

## Positive path

The agent sees grid state, fuel, transfer switch, installed asset condition and the low-reserve alert before relying on backup.

## Negative / guard path

With no power seam, `powerAvailable` returns true (legacy default) and the status read reports no generator — no hidden outage is inferred.

## Exact source citations

- `src/farmbench/tools/registry/operations.ts#get_power_status`
- `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#installedAutomationLoadKw`
- `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
