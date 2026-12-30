# 08 — Settlement and evidence

Does a fixed-seed 365-day year show margin, P&L and liquidation landing in cash, receivables, NAV or buyer standing, or is the book cosmetic?

## Verdict for the lens

**The book is real, not cosmetic.** Over a fixed-seed `1` season the probe showed margin moving from cash to the ledger `margin` asset, nightly marks moving NAV, a margin call being cured by cash deposit, forced liquidations posting balanced P&L and clearing positions, expiry settlement, and final losses landing in cash, accounts payable and NAV.

## Probe walkthrough (seed 1)

| Stage | Observed |
|---|---|
| Opening | cash 10,000,000c; NAV 22,137,700c; 0 futures positions; futures tools available |
| Open four positions | 8,000 short @ 463; 8,000 long @ 463; 4,000 short @ 464; 4,000 long @ 460; margin 8%, fee 1 basis point; cash −888,320 margin −1,110 fees; NAV 22,136,590c |
| Day 3 expiry | `FUT-0-1-004` settled at expiry with cash +151,200c (margin 147,200 + P&L 4,000) |
| Day 4 voluntary close | `FUT-0-1-003` closed at engine mark 465 despite `priceCents: 1`; cash +144,294c (margin 148,480 + P&L −4,000 − fee 186) |
| Day 5 margin call | `FUT-0-1-001` equity 208,320 < floor 227,520 → `MARGIN_CALL`, deadline 7, `enablingTool: deposit_futures_margin` |
| Day 5 cure | deposit 19,201c posted margin debit / cash credit; call cleared |
| Day 8/9 forced liquidation | `FUT-0-1-001` liquidated after its day-8 deadline; posting: cash +187,521, margin −315,521, marketing −128,000, `onceKey` set |
| Day 300 | no open positions; cash 551,847c; margin 0c; NAV 12,386,433c |
| Day 330 late voluntary close | 2,000 short closed by engine mark 473 (spot 471); P&L +14,000, fee 95, cash +90,705 |
| Year end | cash −51,740c; cash mirror −51,740c; margin 0c; accounts payable 1,463,260c; NAV 10,071,676c; 0 open positions; 21 futures postings; 4 margin calls; 3 forced liquidations; 1 expiry |

`assertLedgerBalanced` passed at the early-window checkpoint and at year end. The final `accounts_payable` of 1,463,260c is the documented mechanism for a loss beyond posted margin (`futuresSettlementEntries`), and the NAV drop from opening shows the results are real.

## What remains unverified or weak

- **Season harness note:** to keep the probe under a few minutes, the 365-day clock uses the standard engine `endPhase` with the `markets`, `finance`, `climate` and `events` systems only; the 1m raster agronomy kernel is omitted. It does not touch futures or market prices, but a full default-system season was not wall-clock run in this pass. All agent actions were dispatched through the public tool surface.
- **Stale margin-call deadline (F-01)** and **year-boundary cure truncation (F-02)** mean forced liquidation timing is not fully correct even though all posted cash is balanced.
- **Observation discoverability (F-03, F-04)**: the margin state is available via `get_futures_positions` and the `MARGIN_CALL` notice, but the default observation prunes it and the curve tool rejects delivery-day requests.

## Evidence

- Probe output: `YEAR_END`, `PROBE_COMPLETE`, day snapshots, `FORCED_LIQUIDATION`, `LATE_VOLUNTARY_CLOSE` in [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out).
- Source: `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `#enforceFuturesMaintenance`, `#settleExpiredFutures`; `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts`.
- Docs: `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/events-markets.md#Contracts and futures`.

