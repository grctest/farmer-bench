# Stage 1 — Orientation (chicken)

**Stage verdict:** Partially functional.

**Scope:** `get_herd_status`, `manage_poultry status`, `get_profit_levers`, `get_observation` before buying birds: poultry seam discovery, housing limits, care-due reasons and next enabling tool.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (phase `M/A/E`, domain `livestock`) | source-verified | One `manage_poultry` entry; `status` action is read-only. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified | Generated schema, no action enum (CHK-08). |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Standard phase/round validation. |
| Handler | `src/farmbench/tools/registry/poultry.ts:108-135` (`status`) | source-verified | Projects batches, `layMultiplier`, alert ids. |
| Engine mutation | `src/farmbench/engine/poultry.ts#poultryAlerts` | source-verified | Read-only projection; no state write. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | `advanceHatcheryNight`/`advanceLayerProgramNight` called at 556–557. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | Per-herd cycle invariants. |
| Observation | `src/farmbench/engine/observe-views.ts:1779` (`poultryAlerts`) | source-verified | Alerts reach `get_observation`. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No orientation posting. |

## Positive path

`manage_poultry status` returns registered herds, batch phases, photoperiod, shell quality and per-batch lay multiplier; `poultryAlerts` publishes housing, placement, hatch, molt, shell and light notices into `get_observation`.

## Negative / guard path

A herd with no coop produces `poultry:housing:<id>` with `enablingTool:'create_housing'` (`poultry.ts:493-499`). The placement, light, shell and molt alerts at `poultry.ts:509-548` carry **no** `enablingTool`, so a text-only agent can see the condition but not the named next action.

## Findings

- CHK-08 (Low): `manage_poultry` schema is generated, not action-enumerated — [findings-and-fixes.md](findings-and-fixes.md).
