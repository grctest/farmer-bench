# Stage 7 — Profit and repeatability

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Structure/inventory valuation and NAV computed; F24-01 can suppress spoilage cost and inflate margin. | src/farmbench/engine/scoring.ts#computeDetailedNav / #scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — Planting, tending, harvest, storage and sale tools resolve once.
- **Registration and availability predicate** — A second lot/cycle reachable through public tools.
- **Handler** — Night shrink, grade and sale settlement run from live callers.
- **Engine mutation / Night caller** — `advanceStoredCropQuality` runs each Night.
- **Persisted state and invariants** — Invariants validated at commit; long-storage year boundary not runtime-probed.
- **Observation/alert** — Holding-window alert and enabling sale tool published.
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/crop-quality.ts#advanceStoredCropQuality, engine/scoring.ts#computeDetailedNav / #scoreFarmRun — source-verified

## Stage verdict

Partially functional: loop wired, but free protection setting (F24-01) distorts storability economics and no runtime economics probed.

## Findings touching this stage

- **F24-01 (High)** distorts realized spoilage and margin.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Historical stage analysis above is retained; no runtime probe was run.
