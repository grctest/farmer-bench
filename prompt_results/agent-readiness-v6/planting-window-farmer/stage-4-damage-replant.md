# Stage 4 — Damage and replant

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Crusting/frost/population triggers and season feasibility are persisted, but `getReplantAdvice` prefers caller planting day/rain over stand truth (V28-02). | src/farmbench/tools/registry/observability.ts#getReplantAdvice; src/farmbench/engine/timing-curves.ts#replantTriggered | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `get_replant_advice` (*), `plant_field` with `replant:true` or zone terminate/replant.
- **Registration and availability predicate** — Replant requires a live stand and season feasibility.
- **Handler** — `replantTriggered`/`crustingEmergenceLossFraction` compute from stand state; advice handler overrides with caller values.
- **Engine mutation / Night caller** — Damage persisted by agronomy/Night.
- **Persisted state and invariants** — Stand/replant state validated at commit.
- **Observation/alert** — Failed replant attempts non-destructive with specific codes.
- **Ledger/NAV settlement** — Seed/replant cost posts once.
- **Exact source symbol / evidence class** — engine/timing-curves.ts#replantTriggered, tools/registry/observability.ts#getReplantAdvice, engine/agronomy.ts#createAgronomySystem — source-verified

## Stage verdict

Partially functional: damage curves wired, but advice can be caller-steered (V28-02).

## Findings touching this stage

- **V28-02 (Medium):** caller `plantingDay`/`rainMmLast48h` replace persisted stand truth.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
