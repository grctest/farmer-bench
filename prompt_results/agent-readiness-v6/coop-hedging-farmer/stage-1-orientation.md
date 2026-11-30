# Stage 1 — Orientation

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Co-op equity, reputation, market calendar/bid, options and negotiation state derive from persisted engine truth. | src/farmbench/engine/coop.ts#coopEquityValueCents; src/farmbench/engine/reputation.ts#reputationPriceMultiplier | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets action=calendar|bid`, `get_options`, `get_negotiation_status`, `get_profit_levers` — phase `*` reads/actions.
- **Registration and availability predicate** — Market-domain registry entries; read tools gated by state presence.
- **Handler** — Read handlers resolve contract catalogs, report days and current positions from persisted state.
- **Engine mutation** — No mutation (orientation).
- **Scheduler/Night caller** — Not applicable to reads.
- **Persisted state and invariants** — State validated at commit by `assertStateInvariants`.
- **Observation/alert** — `buildObservation` publishes opportunities/deadlines.
- **Ledger/NAV settlement** — No posting.
- **Exact source symbol / evidence class** — registry/finance.ts#financeToolEntries, registry/markets.ts#marketsToolEntries, registry/advanced-systems.ts#advancedSystemsToolEntries — source-verified

## Stage verdict

Fully functional: orientation reads expose live co-op/position/market state.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
