# Stage 8 — Settlement and evidence

The last test is a fixed-seed year showing margin, P&L and liquidation landing in cash/NAV. A committed mechanic scenario now proves the voluntary-close path is balanced; severe liquidation and the agent's warning loop are not published.

## What works

- `docs/reference/scripted-year-baseline.json:95-124` is a real fixed-seed (`seed:"1"`) `futures_options_settlement` scenario: `buy_futures` with `deliveryDay:200`, `qty:100`, `side:'long'`, then `close_position`; all tool codes `OK`, `ledgerBalanced:true`, `targetValueFlowCents:3572`, `profitCents:-3`, `terminalNavCents:21133997`. The driver steps are at `src/farmbench/runner/scripted.ts:1038-1055`.
- The three-seed reference year is reproducible with checked flags (`docs/reference/scripted-year-baseline.json:16-44`: −470,673 / +883,993 / +1,511,275¢), and `scripts/check-reference-year.ts` verifies NAV/profit/hashes. [[lat.md/validity-evidence#Baselines]]
- Night expiry settlement and forced liquidation are wired (`src/farmbench/engine/market-system.ts:251-253,829-883,1066-1121`), so the mechanics exist for a full-season run even though the committed scenario does not exercise them.

## What is broken or missing for an AI agent

- No fixed-seed scenario drives an adverse move to a maintenance call, forced `close_position` or loss beyond posted margin; the `accounts_payable` branch (`market-system.ts:806-813`) has no published evidence.
- No artifact attributes a NAV delta to a hedge: baseline fields are NAV/profit/hash/lots only (`:14-45`), with no margin/P&L/liquidation counters. An agent cannot publish a score band for hedging. [[lat.md/validity#Publication gates]]

## How to fix

Add a `futures_margin_call` mechanic scenario (adverse seeded move → warning → forced liquidation, plus a loss > margin case) and publish margin/P&L/liquidation counters and NAV deltas in a sibling baseline; add a driver that exercises open, voluntary close and forced liquidation across the year.

## Evidence

- `docs/reference/scripted-year-baseline.json:14-45,95-124`; `src/farmbench/runner/scripted.ts:1038-1055`; `src/farmbench/engine/market-system.ts:251-253,806-813,829-883,1066-1121`.
- `scripts/check-reference-year.ts` (verification of published flags); [[lat.md/validity-evidence#Baselines]].
- Probe unavailable: all `--seed 1` invocations failed with EIO/`Input/output error`; no runtime result fabricated.
