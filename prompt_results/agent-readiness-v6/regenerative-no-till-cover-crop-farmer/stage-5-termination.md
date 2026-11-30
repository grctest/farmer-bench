# Stage 5 — Termination

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Cover N credit, residue, water/erosion and compaction effects reach soil and yield seams; `till` is refused on no-till fields. | src/farmbench/engine/soil.ts#coverCropNitrogenCredit; src/farmbench/engine/tillage-policy.ts#tillageSystemForbids | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `terminate_intercrop`, or a `till` work order that terminates cover biomass.
- **Registration and availability predicate** — Termination requires live intercrop with minimum age; no-till conflict gate.
- **Handler** — `terminateIntercrop` returns N credit and residue; completion writes field effects.
- **Engine mutation / Night caller** — Work-order completion settles synchronously.
- **Persisted state and invariants** — Field/soil state validated; no double-credit within a year.
- **Observation/alert** — Immature/no-till refusal gives specific reason and enabling tool.
- **Ledger/NAV settlement** — No direct cash posting.
- **Exact source symbol / evidence class** — engine/intercropping.ts#terminateIntercrop, engine/tillage-policy.ts#tillageConflictReason — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`. Historical stage analysis above is retained; no runtime probe was run.
