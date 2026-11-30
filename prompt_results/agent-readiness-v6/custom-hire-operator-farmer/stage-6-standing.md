# Stage 6 — Standing

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Timely/late/failed/cancelled work flows through `adjustReputation` and neighbour standing into future quotes and terms. | src/farmbench/engine/reputation.ts#adjustReputation; src/farmbench/engine/community.ts#adjustNeighbourStanding; src/farmbench/engine/finance.ts#applyCustomWorkStandingHit | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `get_reputation`/`get_community` before and after work; `cancel_contractor_booking`.
- **Registration and availability predicate** — Standing/price/terms gates apply across accept/income/hire/cancel paths.
- **Handler** — Handlers adjust reputation and neighbour standing.
- **Engine mutation / Night caller** — Standing effects persisted at commit.
- **Persisted state and invariants** — Standing state validated.
- **Observation/alert** — `buildObservation` exposes standing changes.
- **Ledger/NAV settlement** — Penalty always paired with durable standing effect.
- **Exact source symbol / evidence class** — engine/reputation.ts#adjustReputation, engine/community.ts#adjustNeighbourStanding, engine/finance.ts#applyCustomWorkStandingHit — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
