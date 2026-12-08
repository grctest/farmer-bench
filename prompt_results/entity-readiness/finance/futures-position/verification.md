# Futures position - verification

## Evidence setup

- Seed: **42**
- Ruleset: **current** ruleset in the repository
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed**. No dispatcher probe was authorized; `bun test`, the check chain, a live provider and the lat CLI were not run.

## What was verified (source-verified)

- Constants and alias forwarding: `engine/markets.ts:126-149`.
- Opening, closing, margin deposit tools and their gates: `tools/registry/markets.ts:1050-1300`.
- Balanced settlement maths and loss-past-margin to payables: `engine/market-system.ts:1060-1102`.
- Standing-aware maintenance floor: `market-system.ts:1110-1119`.
- Night order (expiry, mark, enforce, limit, options): `market-system.ts:436-445`.
- Margin-call deadline, cure window and liquidation: `market-system.ts:1219-1313`.
- Expiry settlement and position removal: `market-system.ts:1763-1850`.
- Observation readout: `tools/registry/quotes.ts:653-701`.
- Deadline wall: `engine/observe-alerts.ts:583-590`.
- Margin NAV bucket: `engine/scoring.ts:611`; `market-system.ts:1349-1351`.

## What could not be verified

- Whether a 365-day seed-42 run reaches a terminal state without harness faults (not run).
- Whether `computeNav` counts the `accounts_payable` balance created by a loss past margin as a liability (outside the traced symbols; not re-probed).
- Economic profitability (not run; one seed would not establish it).

## Queries used

`rg` patterns: `FUTURES_INITIAL_MARGIN_RATE|FUTURES_MAINTENANCE_MARGIN_RATE|FUTURES_MARGIN_CURE_DAYS|FUTURES_MARGIN_ENABLING_TOOL|futuresSettlementEntries|futuresMaintenanceFloorCents|depositFuturesMargin`; `FUTURES_CARRY_BPS_PER_DAY|FUTURES_CONVERGENCE_DAYS|futuresMarkPriceCents|futuresQuoteCents`; `MARGIN_CALL:|MARGIN_LIQUIDATION:|deposit_futures_margin`; `namedDeadlines|MARGIN_CALL`.

## Evidence-class summary

| Class | Count of material claims |
|---|---|
| source-verified | all technical claims in stages 1-9 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt caveats FUT-01..03 treated only as leads, rechecked in source |

## Verdict

**Partially functional.** Technical support is partial (observability and default-memory gaps); economic result is not established.

## Enhancement pass

Re-verified against current source (runtime not re-probed; setup unchanged: seed 42, current ruleset, standard diversified farm, 365 days):

- FUT-01 margin-call observability: `tools/registry/quotes.ts:691-698` (always `close_position`), `engine/observe-alerts.ts:583-592` (expiry only), `:3322` (no `MARGIN_CALL`/`MARGIN_LIQUIDATION` map entry), notice at `engine/market-system.ts:1263-1274` - reproduced.
- FUT-02 no default memory on liquidation: `engine/market-system.ts:1278-1314`; `engine/reputation.ts:266-278` - reproduced.
- FUT-03 hypothetical initial margin: `tools/registry/quotes.ts:675-689` - reproduced.
- FUT-04 silent price aliases: `tools/registry/markets.ts:1056-1186`; `engine/markets.ts:156-168` - reproduced.
- NEW-01 year-boundary cure window: `engine/market-system.ts:1242-1259` - deadline is `day + 3` without rolling, and any year change is treated as overdue.
- NEW-02 position id reuse: `tools/registry/markets.ts:1135`, `:1204-1206`; `engine/market-system.ts:1296-1299`, `:1840-1848` - sequence is the live array length.

Resolved open question: `accounts_payable` **is** counted in NAV - `outstandingObligationsCents` includes `accountBalanceCents(state.ledger, 'accounts_payable')` (`engine/scoring.ts:1274-1304`) and feeds the `obligations` bucket (`:624-625`), so an unpaid futures loss lowers NAV once.

What could not be re-verified: a seed-42 365-day run and terminal state, and economic profitability (no probe authorized).

Queries used: `grep` for `MARGIN`, `positions`, `accounts_payable|payable`, `buyerStandingBlock`, `recordDefaultReputation`; direct reads of `tools/registry/quotes.ts:645-701`, `tools/registry/markets.ts:1050-1300`, `engine/market-system.ts:1050-1320`, `:1340-1352`, `:1710-1850`, `engine/observe-alerts.ts:575-614`, `:3275-3364`, `engine/scoring.ts:605-664`, `:1260-1370`, `engine/buyer-standing.ts:60-164`.

Evidence-class summary (enhancement): source-verified - all findings; committed-artifact - none; runtime-probed - none; historical - prompt notes FUT-01..03, rechecked in source.
