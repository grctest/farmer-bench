# Stage 6 — Harvest and sale

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Rotation/amendment/cover effects reach `refinedRotationQualityFactor`, grade/yield and sale value; lot identity persisted and consumed once. | src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor; src/farmbench/engine/markets.ts#sellSpotLot | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `harvest_field`, storage/drying as applicable, `sell_spot`.
- **Registration and availability predicate** — Harvest requires mature, trafficable field; sale requires delivery/buyer gates.
- **Handler** — `applyCropWorkOrderCompletion` writes graded lot; `settleCropNutrientsAtHarvest` exports nutrients once.
- **Engine mutation / Night caller** — Harvest completion via scheduler; sale synchronous.
- **Persisted state and invariants** — Lot consumed once; field history updated at commit.
- **Observation/alert** — `buildObservation` publishes sale opportunities and delivery prerequisites.
- **Ledger/NAV settlement** — Cash posted through lien-guarded sale path.
- **Exact source symbol / evidence class** — engine/crop-completion.ts#applyCropWorkOrderCompletion, engine/crop-nutrients.ts#settleCropNutrientsAtHarvest, engine/markets.ts#sellSpotLot — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
