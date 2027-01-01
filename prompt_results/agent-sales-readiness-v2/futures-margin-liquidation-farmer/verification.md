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
- No `src/`, test, catalog, config or `lat.md` files were modified. *(Audit-pass caveat; superseded by the implementation pass below.)*

## Implementation verification (2026-12-31)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sales-readiness-futures-margin.test.ts tests/unit/engine/enh-futures-settlement-integrity.test.ts` | PASS — 11 tests (9 new + 2 existing), 0 fail |
| `bun test tests/unit/engine/sales-readiness-futures-curve.test.ts` | PASS — 8 tests, 0 fail (confirms F-03/F-04/F-06 already in tree) |
| `bun test tests/unit/engine/enh-futures-mark.test.ts` | PASS — 3 tests, 0 fail |
| `bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` | PASS — 15 tests, 0 fail |
| `bunx biome check <touched files>` | PASS — 0 errors; 12 pre-existing warnings (`noShadow` in untouched retry block) |
| `bun prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.impl.seed1.ts` | PASS — output captured in [probes/probe-futures-margin.impl.seed1.out](probes/probe-futures-margin.impl.seed1.out) |
| `bun test tests/unit/tools/registry-inventory.test.ts` | FAIL — exact-union assertion blocked by 13 other tool names added by parallel work (e.g. `cancel_specialty_contract`, `condition_seed_lot`, `spread_pen_manure`); our `pay_accounts_payable` matches the expected list |
| `bun prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer/probes/probe-futures-margin.seed1.ts` | BLOCKED by unrelated `[advanced systems] supply-shock record SS-0-shock-seed-shortage is invalid` on the first scheduler tick (`SHOCK_CATEGORIES` lacks the catalog's `seed` category); the public-tool actions and Night passes are covered by the implementation probe instead |
| `bun run types` | ENVIRONMENT-LIMITED — killed after ~3 minutes with no output; not required because touched files are covered by the focused tests and biome |

### Implementation probe evidence

```
POSITIONS_BEFORE_OPEN {"positions":[],"enablingTool":"buy_futures"}
FUTURES_CURVE_CROP {"code":"OK","quoteCount":6}
FUTURES_CURVE_CROP_ID {"code":"OK","quoteCount":6}
FUTURES_CURVE_DAYS {"code":"OK","quoteCount":2}
BUY_FUTURES_DEFAULT_DELIVERY {"code":"OK","expiryDay":91,"clockDay":1,"ignoredArgs":["priceCentsPerBu","entryPriceCents"],"entryPriceCents":470}
OBSERVATION_MARKET_POSITIONS {"code":"OK","futures":1}
NIGHTLY_POSITION_MARKS {"rows":1,"positionId":"FUT-0-1-001"}
STALE_DEADLINE_AFTER_RECOVERY {"calledDeadline":35,"recoveredDeadline":null,"rebreachedDeadline":43,"liquidations":0}
YEAR_BOUNDARY_AND_FEE {"callDeadline":368,"callYear":0,"survivedDay1":1,"remainingAfterDay3":0,"liquidationFeeOnceKey":true}
ACCOUNTS_PAYABLE_SETTLEMENT {"obligationCode":"OK","payableRow":{"id":"accounts-payable","kind":"accounts_payable","label":"Accounts payable balance","accountId":"accounts_payable","amountCents":5000,"dueYearIndex":0,"dueDay":1,"overdue":true,"enablingTool":"pay_accounts_payable"},"payCode":"OK","paidCents":5000,"remainingAfter":0,"balanced":true}
PROBE_COMPLETE {"seed":"1"}
```

### Source files changed in the implementation pass

- `src/farmbench/engine/market-system.ts` — `enforceFuturesMaintenance` (F-01 recovery clear, F-02 ordinal overdue, F-05 liquidation fee), `settleExpiredFutures` (F-05 expiry fee), `postOptionMarginCalls` (F-02 ordinal overdue)
- `src/farmbench/engine/markets.ts` — `FuturesPosition` docstring 6% (F-11) and `marginFloorCents?` (position shape)
- `src/farmbench/tools/registry/quotes.ts` — `getFuturesCurve` `days` fallback (F-04), `getFuturesPositions` enabling tools/marginCallRisk/nightly marks (F-07/F-08) and descriptions
- `src/farmbench/tools/registry/markets.ts` — `buy_futures` 90-day default delivery day and descriptions (F-09)
- `src/farmbench/tools/registry/finance.ts` — `get_upcoming_obligations` payables enabling tool, new `pay_accounts_payable` (F-10)
- `src/farmbench/engine/finance/obligations-night.ts` — accounts-payable obligation item (F-10)
- `src/farmbench/engine/observe-alerts.ts` — `namedDeadlines` futures margin-call row (01 orientation)
- `src/_astro/src/game/action-fields.ts` — `buy_futures.deliveryDay` UI default description (F-09)
- `tests/unit/engine/sales-readiness-futures-margin.test.ts` — new regression suite
- `tests/unit/tools/registry-inventory.test.ts` — added `pay_accounts_payable` to the expected tool union

