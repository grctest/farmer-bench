# Stage 4 — Lag and decision value

Scope: verify advice read on day D is only usable from day D+3, and that acting
on stale advice yields a different, observable outcome than waiting.

Evidence class: **source-verified**. Runtime probe: not performed.

## Lag staging

- `get_advice` returns the immediate observation with `decisionUsable: false`
  (`info-advice.ts` line ~797) and, for market topics (`price`, `yield`,
  `basis`, `hta`, `options`, `supply_shock`, `buyer_reputation`), stages a
  `PendingAdviceRequest` via `makePendingAdviceRequest` with
  `dueAt = addInfoDays(current, lagDays) = D+3` (line 653, `market-advice.ts`
  line 346). The result publishes `lagDays: 3`, `publishedLagDays: 3`,
  `decisionUsableAt`, `dueAt`, `signalRef`, `signalExpiry`.
- `get_advice({signalRef})` before delivery resolves through
  `adviceSaleDecision` (`market-advice.ts` line 527), which only reads
  `deliveredSignals`/`lastPriceSignal`, returning `UNKNOWN_ID`.
- Delivery happens in `advanceAdviceNight` (`market-advice.ts` line 394), called
  from `createFinanceSystem` (`finance-system.ts` line 183) during the Night
  tick. A delivered signal is fresh for 3 days
  (`ADVICE_SIGNAL_FRESHNESS_DAYS = 3`, line 79) and expires via
  `adviceSignalFresh`.

## Decision value

- Only a fresh delivered `price` signal can move settlement, through
  `adviceSalePriceMultiplier` (`market-advice.ts` line 563), capped at
  `ADVICE_SALE_PRICE_CAP_BPS = 100` (`sell_spot`,
  `markets-tool-sell-spot.ts` line 703). A stale or unknown ref returns
  `STALE_ADVICE` / `UNKNOWN_ID` and cannot change the quote.
- `basis`/`hta` signals feed contract rails via `adviceContractDecision`; a
  wrong-topic signal returns `WRONG_TOPIC`.

## Assessment of the 3-day lag

- Stage = D+3 as published: the pending request's `dueAt` is D+3.
- **`EB-06` (Medium):** the live tick delivers one day late. `runTick` passes
  `completedClock = state.clock` (pre-advance, `tick.ts` line 96) and
  `createFinanceSystem` uses that clock; the Night tick that rolls into D+4
  morning still has `current.day = D+3`... in practice a request with
  `dueAt = D+3` is first matched on the Night of D+3, becoming resolvable in
  state on D+4 morning. The advertised `decisionUsableAt` is D+3, so one day
  of value is silently lost.
- **`EB-07` (Medium):** for the 6 weather/equipment topics, extension_bulletin
  never stages a pending request (`weatherPending` is gated to
  `paid_weather_service`, line ~695; `equipment` is not in `ADVICE_TOPICS`), so
  the read stays `decisionUsable: false` forever. The 3-day lag is not applied.

## Gate: effective — PARTIAL

For `price` the read is not usable before delivery (correct), but delivery is
one day late (`EB-06`) and weather/equipment reads are never decision-usable
(`EB-07`).
