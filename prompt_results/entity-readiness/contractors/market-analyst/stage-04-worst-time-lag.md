# Stage 4 — Worst time to engage and lag consequences

## Stage verdict

**Not functional.** Because the paid read uses current truth and returns synchronously, a request the day before a spike or after a shock has cleared buys the same immediate number; the 1-day lag and 50,000¢ fee have no timing consequence. No backdating exploit exists, but neither does the advertised timeliness trade-off.

## Persona question

Can a request be backdated? Does acting on a stale or low-accuracy report mint a guaranteed profit? Does requesting before a price spike or after a supply shock cleared differ from requesting on any other day?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst topic=price`; no `requestDay`/`claimDay` argument in fallback schema | source-verified |
| Registration / availability predicate | phase `*` `info-advice.ts:51`; single registration `registry.ts:124` | source-verified |
| Handler | Truth at current day `info-advice.ts:63-66,143-154`; `observedAt` backdate `:263`; lag only widens noise `:186`; no spike/shock branch | source-verified |
| Engine mutation | Fee/hours/visits only `:205-252` | source-verified |
| Scheduler / Night caller | No due-day resolution (`tick.ts:26-43`); real spike/shock systems are independent (`market-rhythm.ts:17,60,83`; `supply-shocks.ts:109,330`) | source-verified |
| Persisted state + invariants | No advice artifact to backdate (`state/types.ts:226-236`) | source-verified |
| Observation / alert | `observation.value` from current truth; no spike/shock field (`info-network.ts:274-287`) | source-verified |
| Ledger / NAV settlement | Fee posts once `:205-224`; no guaranteed-profit path because no sale consumes advice | source-verified |
| Exact source symbols | `marketPrice`, `marketCrop`, `reportStepBps`, `advanceMarketRhythmNight`, `supplyShockPriceMultiplier`, `offsetInfoDays`, `adviceObservation` | source-verified |

## Full trace

**Public tool / action and exact schema.** The fallback schema for `get_advice` admits `source` and `topic` but no day/claim-day argument, so a caller cannot ask for yesterday's price. **No backdate surface exists — pass on the narrow "cannot backdate" check.**

**Registration/availability.** Unchanged: one phase-`*` tool.

**Handler.** `current = { yearIndex: state.clock.yearIndex, day: state.clock.day }` (`info-advice.ts:63-66`) is used both for the truth lookup (`:143-154`) and for the returned labels (`:263-265`). `observedAt: offsetInfoDays(current, -lagDays)` (`:263`; helper `info-state.ts:224`) is a *backdated display label produced by the engine*, not a caller-supplied claim day. The underlying `truth` is always the current market price (`:146`) or current yield/cash (`:148-154`). `stalenessMultiplier = 1 + lagDays * 0.15` (`:186`) only widens the noise, so a lagged read is a *noisier current* read, not a delayed one.

**Engine mutation and scheduler.** No pending request is queued and no Night system resolves one. The real spike/shock mechanics are elsewhere: `MARKET_REPORTS` / `reportStepBps` / `advanceMarketRhythmNight` (`market-rhythm.ts:17,60,83`) apply scheduled price steps on the `markets.report` stream, and `createSupplyShockSystem` / `supplyShockPriceMultiplier` (`supply-shocks.ts:330,109`) ration supply and shift prices. Neither is read by `get_advice` beyond the current spot price, and neither is forecast by it. So "request the day before a spike" and "request after a shock cleared" are indistinguishable from any other day.

**Persisted state/invariants.** There is no stored artifact whose claim day could be compared to its observed day; `infoNotExpired` (`info-state.ts:213`) has no advice caller.

**Observation/alert.** `AdviceObservation` carries only value/errorBand/accuracy/bias/conflict (`info-network.ts:274-287`); no event reference, no claim day, no direction. An agent cannot tell from the report which spike or shock it concerns.

**Ledger/NAV.** A low-accuracy report cannot mint a guaranteed profit because no sale path consumes the observation (stage 2, `spotQuoteForLot` engine-derived). The 50,000¢ is always debited (`:205-224`) whether or not the timing was useful — the economic loss from bad timing is real, but there is no in-engine evaluation of it.

## Positive and negative regression scenarios

- **Positive (target state):** With a scheduled report on day D+1 (`market-rhythm.ts` fixture), a day-D analyst request must deliver a day-D+1-dated observation only on D+1, and the report must name the affected product/volatility band; a day-D+3 request after the shock cleared must report the cleared state. Assert both with a fixed seed.
- **Negative (current truth):** For a day-D request, assert `observedAt.day = D-1` but `observation.value ≈ marketPrice(day D)` up to bias/noise; assert changing `lagDays` to 3 or 0 never changes the truth date; assert no caller links `reportStepBps` or `supplyShockPriceMultiplier` to the analyst output. After the fix, a stale/low-accuracy signal must not be usable as a guaranteed-profit input at the sale gate.

## Stage findings

MA-02 (High — lag does not delay), MA-04 (High — no spike/shock content; unsupported topics mislabeled), MA-01 (Critical — no decision bridge, so no mint but no value). See [findings-and-fixes.md](findings-and-fixes.md).

## Historical note

`agent-sales-readiness-v2/...` F-03 and F-01 cover this; **historical**, current status **source-verified**.
