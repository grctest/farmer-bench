# Stage 6 — Settlement

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Irrigation completion reaches soil water, ET/Ky yield, drainage, nutrient uptake and pumping-energy ledger; VRI can double-count saved water via the depth defect (F27-01). | src/farmbench/engine/yield.ts#etDeficitYieldFactor; src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — All irrigation and sale tools resolve once.
- **Registration and availability predicate** — Completion gates and sale outlets share moisture/quality/lien/delivery rules.
- **Handler** — `applyIrrigateCompletion` and nutrient uptake settle persisted water.
- **Engine mutation / Night caller** — Night passes settle water and energy.
- **Persisted state and invariants** — Water/ledger state validated at commit.
- **Observation/alert** — `buildObservation` exposes advice and persisted water.
- **Ledger/NAV settlement** — Energy/receivable/cash posted once.
- **Exact source symbol / evidence class** — engine/water-rights.ts#applyIrrigateCompletion, engine/yield.ts#etDeficitYieldFactor, engine/scoring.ts#scoreFarmRun — source-verified

## Stage verdict

Partially functional: settlement wired, but VRI depth defect distorts water actually delivered.

## Findings touching this stage

- **F27-01 (High)** under-waters zoned fields relative to charges.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`. Historical stage analysis above is retained; no runtime probe was run.
