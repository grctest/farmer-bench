# Stage 1 — Orientation

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Soil pH/nutrients/water, tillage policy and cover status derive from persisted field/soil state. | src/farmbench/engine/soil.ts; src/farmbench/engine/tillage-policy.ts#tillagePolicyFor | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, `get_intercrop_status` — phase `*` reads.
- **Registration and availability predicate** — Field/soil reads available without hidden prerequisites.
- **Handler** — Read handlers resolve rotation, pH/nutrients/water, tillage policy and cover status from state.
- **Engine mutation** — No mutation (orientation).
- **Scheduler/Night caller** — Not applicable to reads.
- **Persisted state and invariants** — State validated at commit.
- **Observation/alert** — `buildObservation` publishes field readiness and enabling tools.
- **Ledger/NAV settlement** — No posting.
- **Exact source symbol / evidence class** — registry.ts#TOOL_REGISTRY, registry/observability.ts — source-verified

## Stage verdict

Fully functional (F22-01 affects budget accuracy, not availability).

## Findings touching this stage

None in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
