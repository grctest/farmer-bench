# Stage 1 — Orientation (resilient-power farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**; runtime not re-probed.

## Scope
`get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status`: grid state, generator capacity/fuel, installed load, rule/asset condition, service deadlines, next enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Four status reads registered once in current registries. | source-verified |
| Reachable | Provider-visible status reads under `registry.ts:741,715`. | source-verified |
| Executed | Dispatcher `invokeTool:901` routes reads; no mutation. | source-verified |
| Effective | `get_power_status` exposes `installedSwitchConditionPct` and install note (`operations.ts:1026-1037`); M-39-1 observability half fixed. | source-verified |
| Observable/recoverable | `buildObservation:2702` and status tools name missing generator asset. | source-verified |
| Settled/durable | Read-only; no posting. | source-verified |
| Repeatable/economical | Pure reads; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status`.
- **Registration/availability:** `operations.ts:1001`; infrastructure/automation registry entries; `TOOL_REGISTRY:579`.
- **Handler:** status read handlers.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none; status reflects `advancePowerNight:232` and asset condition.
- **Persisted state/invariants:** power/automation/infrastructure state; `assertInfrastructureState:1543`, `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`, failure alerts with `repair_infrastructure_asset` enabling tool.
- **Ledger/NAV:** none at read time.
- **Exact symbols:** `src/farmbench/tools/registry/operations.ts:1001,1026`; `src/farmbench/engine/power-system.ts:124,155,232`; `src/farmbench/engine/observe.ts:2702`.

## Positive path
Install a generator and open status; assert installed switch condition, fuel and load coverage are disclosed.

## Negative / guard path
Open status with fuel but no installed asset; assert the enabling tool is named (M-39-1 half fixed).

## Findings raised in this stage
None (M-39-1 observability fixed; the helper gate remains stage 2).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`, `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`. Historical stage analysis above is retained; no runtime probe was run.
