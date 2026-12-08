# Verification - futures margin, mark-to-market and liquidation

## Fixed evidence setup

- Seed: 42 (the brief's fixed evidence seed; the prompt's persona example is `--seed 1`).
- Ruleset: current single mode (the former `realism_v1` baseline).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime behaviour: **not re-probed**. The brief does not authorise a dispatcher probe and forbids running the harness or the full check chain.

## Verified in current source

- `FuturesPosition` fields, 8% initial and 6% maintenance rates, carry/convergence constants: `src/farmbench/engine/markets.ts:101-149`.
- `buy_futures` prices from `futuresQuoteCents`, checks cash, posts the margin pair, and appends the position: `src/farmbench/tools/registry/markets.ts:1047-1188`.
- `close_position` exits at `futuresMarkPriceCents` and posts `futuresSettlementEntries`: `src/farmbench/tools/registry/markets.ts:1191-1265`.
- `deposit_futures_margin`: `src/farmbench/engine/market-system.ts:1126-1216`; tool at `registry/markets.ts:1268-1300`.
- Night pipeline order (expiry, mark, maintenance, limit fills): `src/farmbench/engine/market-system.ts:436-445`.
- Balanced settlement arithmetic, including the accounts-payable fallback: `src/farmbench/engine/market-system.ts:1060-1102`.
- Maintenance floor, call notice, cure window and forced liquidation: `src/farmbench/engine/market-system.ts:1110-1314`.
- Margin is a NAV asset: `src/farmbench/engine/ledger.ts:64`; `src/farmbench/engine/scoring.ts:695`, `:813`, `:841`.
- Observation slice: `src/farmbench/engine/observe-views.ts:883-952`.

## Could not verify

- Any actual 365-day cash/NAV outcome (no probe).
- That the dispatcher reaches each handler in a live session (only registration and phase gating were read).
- Whether the reference baseline exercises a profitable or losing futures path (the baseline was not re-run or re-read numerically).

## Queries used (rg patterns)

`FUTURES_INITIAL_MARGIN_RATE|FUTURES_MAINTENANCE_MARGIN_RATE|FUTURES_CARRY_BPS_PER_DAY|FUTURES_CONVERGENCE_DAYS|interface FuturesPosition`, `futuresSettlementEntries|enforceFuturesMaintenance|depositFuturesMargin|futuresMaintenanceFloorCents|buy_futures|close_position`, `marginCallDeadline|MARGIN_CALL|marginCallRisk|futures_expiry`, `createMarketSystem|createFinanceSystem`, `createMarketState\(`.

## Evidence-class summary

- source-verified: all findings and stage verdicts above.
- committed-artifact: existence of the scripted futures scenario and the reference baseline file (not rechecked).
- runtime-probed: none.
- historical: none relied on.

## Overall verdict

**Partially functional.** Technical support is real (balanced margin/P&L/liquidation with live callers), but observation/enforcement disagree, a recovered call leaves a stale deadline, and margin standing is keyed to the wrong counterparty. Economic result over a full year is **not verified**.

## Enhancement pass

- Re-verified against current source (2026-12-08), no probe:
  - `FuturesPosition` `markets.ts:101-122`; rates `:126-139`.
  - `buy_futures` `registry/markets.ts:1047-1188`; `close_position` `:1191-1265`; `deposit_futures_margin` `market-system.ts:1126-1216`.
  - Night order `market-system.ts:436-445`; settlement helper `:1060-1102`; floor `:1110-1119`; maintenance/call/liquidation `:1219-1314`.
  - Observation slice `observe-views.ts:883-952`.
  - New: position-id allocation `registry/markets.ts:1135`, `advanced-systems.ts:1290`.
- Grep queries used: `FUTURES_INITIAL_MARGIN_RATE|FUTURES_MAINTENANCE_MARGIN_RATE|FUTURES_CARRY_BPS_PER_DAY|FUTURES_CONVERGENCE_DAYS`; `futuresSettlementEntries|enforceFuturesMaintenance|depositFuturesMargin|futuresMaintenanceFloorCents`; `COUNTERPARTY.processor`; `optionMarginCallCents`; `positions.*padStart`; `assertStateInvariants`.
- Could not re-verify: any 365-day cash/NAV outcome, live dispatcher reachability, or the reference baseline (no probe authorised).
- Evidence-class summary: source-verified for every re-checked claim; runtime-probed 0; committed-artifact not rechecked.
