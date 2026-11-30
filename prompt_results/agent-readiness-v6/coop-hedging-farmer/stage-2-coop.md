# Stage 2 — Co-op

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `PATRONAGE_CASH_PCT`, `coopEquityValueCents`, `capitalCallCents` and once-per-year Night settlement drive cash/equity/payable and NAV haircuts. | src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT; src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls; src/farmbench/engine/finance/transfers-night.ts#patronageNight | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `join_coop`, `coop_capital_call`/`schedule_coop_capital_call`, `record_coop_failure`, `leave_coop`.
- **Registration and availability predicate** — Finance registry, market/opening-state prerequisites.
- **Handler** — Handlers post membership shares, equity and scheduled payables.
- **Engine mutation / Night caller** — `settleDueCoopCapitalCalls` and `writeDownCoopFailure` run in `lending-night.ts`; `patronageNight` in `finance-system.ts`.
- **Persisted state and invariants** — Co-op equity/liability persisted and validated at commit.
- **Observation/alert** — Payable wall via `upcomingObligationItems`.
- **Ledger/NAV settlement** — Cash/equity/receivable post once; NAV haircut on failure.
- **Exact source symbol / evidence class** — engine/coop.ts, engine/coop-system.ts, engine/finance/transfers-night.ts — source-verified

## Stage verdict

Fully functional; no co-op finding remains.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Historical stage analysis above is retained; no runtime probe was run.
