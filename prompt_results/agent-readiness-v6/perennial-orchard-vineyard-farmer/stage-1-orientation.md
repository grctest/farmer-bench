# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Disclose bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`, field state, and overdue-care alerts before any capital is committed via `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, and `get_observation`.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` orders 150.85/150.8 | `get_perennial_profiles` and `get_perennial_status` are `phase: '*'`, `readOnly: true`, registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS` | generated closed schema admits the no-arg read tools |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/dispatcher.ts#invokeTool` | no required args; non-destructive read path |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` `get_perennial_profiles` / `get_perennial_status` invokes | maps `PERENNIAL_PROFILES` and `TRAINING_SYSTEM_FACTORS` into disclosure data |
| Engine mutation | none (read-only) | state returned unchanged |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#PerennialBlockState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | block fields validated at commit |
| Observation | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | care deadlines and payback warnings are published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav` | read tools do not post |

## Positive path

`get_perennial_profiles` returns `bearingAgeYears`, `careWindows`, `establishmentCostCentsPerAcre`, `trainingSystems`, `realizableValueCentsPerAcre`, and `noMonetizationPath: bearingAgeYears > 1` for every profile. `get_perennial_status` computes `ageYears`, `yearsToBearing`, `salvageValueCents`, `costVsRealizableValue`, and `paybackBeyondHorizon` with an explicit warning string, plus an `alerts` count from `perennialBlockAlerts`.

## Negative / guard path

A field without a block yields an empty `blocks` list and `horizonWarning: null`. `perennialBlockAlerts` emits `perennial:prune:*` and `perennial:thin:*` events with `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, and an `enablingTool` when an annual stamp is missing. All four profiles disclose a deadline that exceeds the horizon before capital is committed.

## Findings

No stage-specific finding. The disclosed bearing-age impossibility is tracked at [stage 7](stage-7-profit-and-boundary.md) as F17-01.
