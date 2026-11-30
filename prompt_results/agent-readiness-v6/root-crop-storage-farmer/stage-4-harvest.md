# Stage 4 — Harvest

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality` and `harvestQualityOverlay` attach grade/storability to the exact lot; tare shrink and root units applied. | src/farmbench/engine/crop-quality.ts#potatoBlightQuality / #potatoCureOutcome / #sugarBeetQuality; src/farmbench/engine/harvest.ts#harvestToInventory | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `harvest_field`.
- **Registration and availability predicate** — Harvest requires mature, trafficable field and passing label/REI gate.
- **Handler** — `harvestToInventory` creates graded lot; completion settles work order.
- **Engine mutation / Night caller** — Harvest completion via scheduler.
- **Persisted state and invariants** — Lot created once; invariants validate quantity at commit.
- **Observation/alert** — Harvest refusals specific (immature/trafficability/label).
- **Ledger/NAV settlement** — Lot posted once.
- **Exact source symbol / evidence class** — engine/harvest.ts#harvestToInventory, engine/crop-quality.ts#harvestQualityOverlay, engine/application-constraints.ts#harvestAllowed — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Historical stage analysis above is retained; no runtime probe was run.
