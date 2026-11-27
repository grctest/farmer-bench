# Stage 4 — Lag and decision value

## Stage verdict

**Partially functional.** A genuine 3-day-delayed signal is staged and Night-resolved, but the observation returned by the read is a backdated *current* read, and even the fresh signal never changes an economic variable.

## Persona question

If I read on day D, can I use it before day D+3? Does waiting for the lag change what I can actually do, or only a label/memo?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice ... topic=price` returns `dueAt`/`signalRef`/`provisional:true`; `signalRef` read path `info-advice.ts:241-268,564-569` | source-verified |
| Registration / availability predicate | phase `*` single entry `info-advice.ts:201-212` | source-verified |
| Handler | `observedAt=offsetInfoDays(current,-lagDays)` `:466`; immediate `observation` `:455-460`; `makePendingAdviceRequest` `:501-512` | source-verified |
| Engine mutation | `PendingAdviceRequest{dueAt:current+3}` `market-advice.ts:275-304` | source-verified |
| Scheduler / Night caller | `advanceAdviceNight` resolves due requests on current truth `market-advice.ts:306-368`; wired `finance-system.ts:146`; `runTick` `tick.ts:99-104` | source-verified |
| Persisted state + invariants | `pendingAdviceRequests`/`lastPriceSignal` `invariants-extra.ts:1126-1185` | source-verified |
| Observation / alert | `adviceSaleDecision(stale→STALE_ADVICE)` `market-advice.ts:370-388`; `advice_sale` opportunity `profit-opportunities.ts:337-343,518-527` | source-verified |
| Ledger / NAV settlement | `sell_spot` validates signal then appends memo only; price engine-derived `markets-tool-sell-spot.ts:107-133,579-601` | source-verified |
| Exact source symbols | `makePendingAdviceRequest`, `advanceAdviceNight`, `adviceSaleDecision`, `adviceSignalFresh`, `adviceSaleMemo`, `offsetInfoDays`, `stalenessMultiplier` | source-verified |

## Full trace

**What is actually delayed.** For a market topic (the default `price`; `isAdviceTopic` `market-advice.ts:36-53`), the handler stages `makePendingAdviceRequest` with `dueAt = addInfoDays(current, 3)` (`info-advice.ts:501-512`; `market-advice.ts:275-304`). The reply publishes `dueAt`, `signalRef`, `provisional:true` (`:564-569`). At Night, `advanceAdviceNight` resolves requests with `dueAt <= clock` from **then-current** engine truth (`market-advice.ts:314-345`) into `lastPriceSignal`. So the decision-usable, stored signal genuinely uses day-D+3 truth for a day-D read. This is a real lag — longer and more decision-relevant than the neighbour source.

**What is not delayed.** The `observation` returned immediately by the read uses `truth = marketPrice(...)` at day D (`info-advice.ts:382-396,455-460`) and only backdates its `observedAt` label via `offsetInfoDays(current,-lagDays)` (`:466`). `stalenessMultiplier = 1.45` merely widens the noise (`:437`). So an agent acting on the returned `observation` on day D is acting on a noisier *current* read, not a delayed one (EB-04, Medium).

**Usage gate.** `get_advice signalRef=...` resolves the stored signal through `adviceSaleDecision`, which rejects `UNKNOWN_ID` (no matching signal) or `STALE_ADVICE` (past `expiresAt = dueAt+3`, `market-advice.ts:183-195,370-388`). `sell_spot` applies the same gate before settlement (`markets-tool-sell-spot.ts:107-125`). For a D+3 signal, freshness spans D+3..D+6. A stale action therefore differs from a fresh one by a **specific rejection code**, not by a different price.

**Decision value is advisory-only.** `adviceSaleMemo` appends ` signal=<ref> topic=... value=...±...` to the ledger memo (`market-advice.ts:390-393`; `markets-tool-sell-spot.ts:126-133`); `sellSpot`/`sellSpotLot` receive the engine-derived `effectivePrice` (`:579-601`). No sale quantity, price, quality, or standing depends on the advice value. This is EB-03 (High): the signal has no economic consequence beyond a memo. The `advice_sale` opportunity only advertises `sell_spot` (`profit-opportunities.ts:337-343`).

**Fidelity drop.** `advanceAdviceNight` calls `adviceObservation(request.sourceId, grounded.truth, request.noise)` (`market-advice.ts:322-326`) without the captured `request.fidelity`, so the delivered band uses fidelity 1 while the immediate read used 0.76. This is EB-02 (High).

## Positive and negative regression scenarios

- **Positive:** With a scheduled price change on day D+3, a day-D read must deliver a day-D+3-dated signal on D+3 and a `STALE_ADVICE` after D+6; a day-D `signalRef` used before the due day must not resolve.
- **Negative:** Assert the immediate `observation.value` is computed from day-D truth (changing lag to 0 or 1 changes noise width and `observedAt` label but not the truth date); assert `sell_spot` with and without a fresh signal yields the same cash and NAV, differing only in memo. After fixes, the delivered band must match the captured fidelity and the signal must move a defined decision variable.

## Stage findings

EB-04 (Medium — lag mislabeled on immediate observation), EB-03 (High — advisory-only decision value), EB-02 (High — fidelity dropped at delivery).
