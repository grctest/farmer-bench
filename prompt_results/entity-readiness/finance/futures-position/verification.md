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
