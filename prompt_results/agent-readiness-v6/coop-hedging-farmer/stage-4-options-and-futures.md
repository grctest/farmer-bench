# Stage 4 — Options and futures

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Premiums/strikes, intrinsic/time value, exercise and `FUTURES_INITIAL_MARGIN_RATE` are engine-derived and settled at Night. | src/farmbench/engine/options.ts#settleOptionPosition; src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `open_option`, `settle_option`, `buy_futures`, `close_position`.
- **Registration and availability predicate** — Advanced-systems registry; catalog premium/strike and cash-margin prerequisites.
- **Handler** — Positions open/close through engine mark helpers.
- **Engine mutation / Night caller** — `settleOptionPosition` (financial-lifecycle.ts) and `futuresSettlementEntries` (market-system.ts) run Night.
- **Persisted state and invariants** — Position ledger balanced and validated at commit.
- **Observation/alert** — Option/futures expiry deadlines with enabling tools.
- **Ledger/NAV settlement** — Balanced cash/NAV posting.
- **Exact source symbol / evidence class** — engine/options.ts, engine/market-system.ts#futuresSettlementEntries, engine/financial-lifecycle.ts — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
