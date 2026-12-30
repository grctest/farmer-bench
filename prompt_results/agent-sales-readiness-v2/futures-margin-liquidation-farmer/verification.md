# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, plus a fixed-seed dispatcher probe.

## Evidence classes

- `source-verified` — file/symbol presence and live caller chains traced in `src/`.
- `runtime-dispatcher-probed` — executed `createRun({seed:'1'})` → `createSession` → `invokeTool` through the public tool surface.
- `runtime-engine-probed` — isolated market-system Night replays for the year-boundary and stale-deadline defects.

## Runtime probe summary

Probe: `bun prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.ts`
Output: [probes/probe-futures-margin.seed1.out](probes/probe-futures-margin.seed1.out)

| Check | Observed |
|---|---|
| Futures tools present before opening | `buy_futures`, `close_position`, `deposit_futures_margin`, `get_futures_curve`, `get_futures_positions`, `roll_futures` |
| Opening cash / NAV | 10,000,000c / 22,137,700c |
| Initial margin via `buy_futures` (8,000 @ 463) | margin 296,320c, fee 370c, cash delta −296,690c, margin ledger +296,320c |
| Nightly mark (day 4 / day 5) | day 4 mark 464 / unrealized −8,000c; day 5 mark 474 / unrealized −88,000c |
| Margin call | day 5 `FUT-0-1-001` equity 208,320c < floor 227,520c; `MARGIN_CALL` deadline 7 |
| Cure deposit | 19,201c; deadline cleared; margin 315,521c |
| Forced liquidation | day 8/9; cash +187,521c, margin −315,521c, marketing −128,000c; onceKey set |
| Voluntary close with forged price | `priceCents: 1` echoed in `ignoredArgs`; engine exit 465, P&L −4,000c, cash +144,294c |
| Expiry settlement | day 3 `FUT-0-1-004`: cash +151,200c, margin −147,200c, other_income +4,000c |
| Ledger parity | `assertLedgerBalanced` true; cash ledger == cash mirror at early-window and year end |
| Full 365-day season | 21 futures postings; 4 margin calls; 3 forced liquidations; 1 expiry; year-end AP 1,463,260c; NAV 10,071,676c |
| Stale deadline on recovered position | `FUT-0-5-005` deadline 9 retained through day 15 with `marginCallRisk: false` |
| Year-boundary replay | day 365 call deadline 368 → liquidated year 1 day 1 (instead of day 3) |

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/engine/markets.ts#FuturesPosition` | yes | yes | `market-system.ts`, `tools/registry/markets.ts`, `quotes.ts` |
| `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` | yes | yes | `buy_futures`, `get_futures_positions`, `advanced-systems.ts` |
| `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | yes | yes | `close_position`, `enforceFuturesMaintenance`, `settleExpiredFutures` |
| `src/farmbench/engine/market-system.ts#enforceFuturesMaintenance` | yes | yes | `market-system.ts` Night funnel (`:576`) |
| `src/farmbench/engine/market-system.ts#nightlyPositionMarks` | yes | yes | tests only — **no live caller** (F-08) |
| `src/farmbench/tools/registry/markets.ts#buy_futures` | yes | yes | registered tool `buy_futures` (probed) |
| `src/farmbench/tools/registry/markets.ts#close_position` | yes | yes | registered tool `close_position` (probed) |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | `systems.ts` (`:286`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation`; sales slice built in `observe-views.ts:7969` |
| `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` | yes | yes | dispatcher `assertSourceDerivedArgs` |

## No-caller helpers recorded

- `src/farmbench/engine/market-system.ts#nightlyPositionMarks` — exported, documented, only called by tests.
- `src/farmbench/engine/markets.ts#FUTURES_CONVERGENCE_DAYS` — documented compatibility constant; no live caller (noted, not a defect).

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/events-markets.md#Contracts and futures` | yes |

## Caveats

- The probe clock for the 365-day season used the standard `endPhase` with `markets`, `finance`, `climate` and `events` systems to avoid the 1m raster kernel cost; no futures/market logic differs.
- No live model provider was called.
- No `src/`, test, catalog, config or `lat.md` files were modified.

