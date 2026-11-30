# Stage 7 — Profit

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Terminal ledger/NAV/invariants verified structurally; no fixed-seed persona run executed. | src/farmbench/engine/scoring.ts#computeNav / #scoreFarmRun; src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — All service, capital and revenue tools resolve once.
- **Registration and availability predicate** — A second job cycle reachable through public tools.
- **Handler** — Night booking/standing sweeps run each tick.
- **Engine mutation / Night caller** — Night lifecycle sweeps run.
- **Persisted state and invariants** — Terminal ledger/NAV/invariants validated at commit.
- **Observation/alert** — Standing/deadlines published.
- **Ledger/NAV settlement** — Ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/scoring.ts#scoreFarmRun, engine/state/invariants.ts#assertStateInvariants — source-verified

## Stage verdict

Partially functional: loops wired, but economics unverified and F26-02 (Low) remains.

## Findings touching this stage

- **F26-02 (Low)** is the only open finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
