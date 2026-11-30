# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_field_status`, `get_herd_status` or `get_apiary_quality`, `get_profit_levers`, `get_observation`; verify both domains, prerequisites, care/work deadlines and shared capacity before starting.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Field/herd/apiary/status tools registered once. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `tools/livestock/apiary.ts#apiaryToolEntries` | source-verified | Pass |
| Reachable | Reads available across phases; domains activate from state presence. | `src/farmbench/engine/active-domains.ts#activeDomains`; `registry.ts#availableToolsForState` | source-verified | Pass |
| Executed | Handlers project persisted field/herd/apiary state. | `runner/dispatcher.ts#invokeTool`; `tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | Both domains coexist and are simulated in canonical order. | `src/farmbench/engine/systems.ts#createStandardSystems`; `tick.ts#CANONICAL_SYSTEM_ORDER` / `#runTick` | source-verified | Pass |
| Observable / recoverable | Care/work deadlines and enabling tools disclosed in observation. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Read-only; state validated by invariants after mutations. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Read-only; combined profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four named read tools.
- **Registration / availability predicate:** cross-phase reads; active domains from state.
- **Handler:** read-only projections.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** mixed-domain validity checked.
- **Observation / alert:** deadlines and enabling tools.
- **Ledger / NAV / settlement:** combined NAV via separate read.

## Positive path

Read both domains' status and capacity before choosing the linked pair; assert both visible and valid.

## Negative / guard path

A missing partner domain yields an empty projection, not a fabricated one.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
