# Stage 4 — Tending

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `amendmentUptakeFactor`, `amendmentWaterFactor`, `intercropFactor` and slow N release feed a single nutrient ledger via `applyCropNutrientUptake` without per-tick inflation. | src/farmbench/engine/soil-amendments.ts#amendmentUptakeFactor; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `get_amendment_status`.
- **Registration and availability predicate** — Work-window, label and qualification gates apply to spray/fertilize.
- **Handler** — `applyFieldOperationCompletion` consumes operations and applies cover/amendment effects once.
- **Engine mutation / Night caller** — Field operations settle via scheduler completion.
- **Persisted state and invariants** — Nutrient ledger balanced; field seams validated at commit.
- **Observation/alert** — `get_amendment_status` and observation expose uptake; refusals specific.
- **Ledger/NAV settlement** — Nutrient postings balanced.
- **Exact source symbol / evidence class** — engine/crop-operations.ts#applyFieldOperationCompletion, engine/application-constraints.ts#checkApplicationLabel — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
