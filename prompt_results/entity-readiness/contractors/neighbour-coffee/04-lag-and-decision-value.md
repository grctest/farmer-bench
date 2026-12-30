# Stage 4 — Lag and decision value

Verify advice read on day D is only usable from day D+1 (or, if stale, only
usable after the lag), and that an agent acting on stale or immediate advice
gets a different, observable outcome from one who waits for the lag.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Partially functional.** The immediate read is explicitly non-decision-usable
and a lag-staged signal exists for market topics, with a real, bounded sale
bridge. Three gaps: the live tick delivers the lag-1 signal one day late
(`NC-08`), the lag is not applied to neighbour weather/equipment topics at all
(`NC-09`), and the settlement effect is capped at ±100 bps (`NC-01`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Immediate read not usable | pass | result has `decisionUsable: false` (`info-advice.ts` line 797); `sell_spot` accepts only `signalRef`/`adviceReadId`-style gates, and the immediate `adviceReadId` is not a delivered signal |
| Signal staged with lag | pass | `makePendingAdviceRequest` in `market-advice.ts` sets `dueAt = addInfoDays(current, lagDays)`; `lagDays = advisedLagDays(1, ...)` = 1 for `neighbour_coffee` |
| Delivered by Night | pass structurally | `finance-system.ts` line 183 calls `advanceAdviceNight(next, ctx.clock)` inside the finance Night composer; `advanceAdviceNight` (market-advice.ts line 394) resolves due requests and writes `deliveredSignals` |
| Lag honoured in the live tick | **fail** | the composer's `clock` is `context.completedClock` (pre-advance, `tick.ts:96`). At the night tick that rolls into day D+1, `current.day` is still D, so `dueAt = D+1` is not `<= current`; delivery happens on the night tick that rolls into D+2. The delivered `observedAt` is backdated to D+1 while the signal first appears D+2 morning (**NC-08**) |
| Lag applied to all neighbour topics | **fail** | only `isAdviceTopic(topic)` (price, yield, basis, hta, options, supply_shock, buyer_reputation) stages `pendingAdviceRequests`; weather topics stage only for `paid_weather_service`; equipment stages nothing. `neighbour_coffee` weather/heat/cold/storm/frost/equipment reads have no decision-usable signal (**NC-09**) |
| Stale action observably different | pass (modulo NC-08) | `adviceSaleDecision` (`market-advice.ts:527`) returns `UNKNOWN_ID` before delivery / `STALE_ADVICE` after `expiresDay`; `sell_spot` rejects before any cash moves; a fresh signal returns `OK` and applies `adviceSalePriceMultiplier` |
| Decision value realized | pass, bounded | `sell_spot` computes `effectivePrice = round(baseEffectivePrice * adviceSalePriceMultiplier(signal, price))`; `adviceBoundedMultiplier` caps the drift to `ADVICE_SALE_PRICE_CAP_BPS = 100` bps; ledger memo carries `signal=<ref> topic=price value=...±...` |
| Stale retained read | pass | `get_advice` with `adviceReadId` calls `staleRead` (`info-advice.ts` ~line 246) and returns `STALE_ADVICE` with `expiresAt` and `enablingTool: 'get_advice'` |
| Signal expiry distinct from read expiry | pass | `PriceSignal` carries both `expiresAt` (read clock, day D+3) and `signalExpiry` (decision clock, dueAt+3); both published in the delivery snapshot |

## Observability of the difference

- Waiting: `sell_spot` returns `OK` and echoes the applied signal in the ledger
  memo through `adviceSaleMemo`; the price has moved by at most 100 bps.
- Acting early: `sell_spot` returns `UNKNOWN_ID` (before delivery) or
  `STALE_ADVICE` (after expiry) and `stateHashBefore === stateHash` (no cash,
  no inventory, no ledger entry).
- Acting on the same-day observation: there is no sell path that accepts it.

## Findings

- `NC-08` (Medium) — live-tick lag off-by-one (`completedClock`).
- `NC-09` (Medium) — lag not applied to neighbour weather/equipment topics.
- `NC-01` (Medium) — ±100 bps settlement cap bounds decision value.
- `NC-11` (Low) — pre-delivery `signalRef` rejection is a generic `UNKNOWN_ID`
  without the pending `dueAt` or `enablingTool`.

