# Stage 3 — Inputs and planting

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `INTERCROP_PROFILES` and `AMENDMENT_PROFILES` bound seeding costs/competition and application caps; paid records persist. | src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES; src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `order_input`, `plant_field`, `plant_intercrop`, `apply_soil_amendment`.
- **Registration and availability predicate** — Catalog seed/cover/amendment IDs, next-morning delivery and work-order activation gate planting.
- **Handler** — `plantIntercrop`/`applySoilAmendment` persist paid field records.
- **Engine mutation / Night caller** — Work orders bind resources or queue; scheduler completion applies effects.
- **Persisted state and invariants** — Input costs post once; field seams validated.
- **Observation/alert** — `get_amendment_status`/`get_intercrop_status` expose persisted cover/amendment state.
- **Ledger/NAV settlement** — Input cost posted once.
- **Exact source symbol / evidence class** — engine/intercropping.ts#plantIntercrop, engine/soil-amendments.ts#applySoilAmendment, tools/registry-work-order-planting.ts — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
