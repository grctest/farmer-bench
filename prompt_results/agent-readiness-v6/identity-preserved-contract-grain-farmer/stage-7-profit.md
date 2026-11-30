# Stage 7 — Profit

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Recorded contract year premium/costs reconcile through ledger/NAV; no fixed-seed persona run executed. | src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — Contract, identity, settlement and read tools resolve once.
- **Registration and availability predicate** — A second conforming/failed-lot cycle reachable through public tools.
- **Handler** — Night delivery-miss and settlement sweeps run each tick.
- **Engine mutation / Night caller** — Night lifecycle sweeps run.
- **Persisted state and invariants** — Terminal invariants validated; year rollover not runtime-probed.
- **Observation/alert** — Failed gates and deadlines published (except F25-01 specialty deadline).
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/scoring.ts#computeNav / #scoreFarmRun, engine/state/invariants.ts#assertStateInvariants — source-verified

## Stage verdict

Partially functional: loops wired, but economics unverified and F25-01 leaves a delivery deadline invisible.

## Findings touching this stage

- **F25-01 (Medium)** risks an unnoticed delivery miss.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
