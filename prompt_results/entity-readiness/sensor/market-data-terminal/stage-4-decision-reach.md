# Stage 4 — Decision reach

**Stage verdict: Fully functional.** A terminal-tightened price signal is a real, agent-visible marketing input: a fresh persisted signal can move a `sell_spot` quote within the published 100 bps cap, and the feed/next action is disclosed through observations, opportunities, alerts and the daily prompt.

## Evidence matrix

| Gate | Result | Exact source symbol / lines | Class |
|---|---|---|---|
| Exposed | Pass | `sell_spot` registered once (`markets-tool-sell-spot.ts:128`) with `signalRef`; `get_advice` (`:239`) issues the `signalRef` at `info-advice.ts:756` | source-verified |
| Reachable | Pass — signal resolution requires a stored, fresh signal and matching crop | `market-advice.ts#adviceSaleDecision:485-508` (`UNKNOWN_ID`/`STALE_ADVICE`), crop check `markets-tool-sell-spot.ts:173-180` | source-verified |
| Executed — real decision effect | Pass | `markets-tool-sell-spot.ts:154-172,701-719` applies `adviceSalePriceMultiplier` from `market-advice.ts:521-531`; `adviceBoundedMultiplier:533-555` clamps drift to ±100 bps | source-verified |
| Effective — no caller value reaches settlement | Pass | caller supplies only `signalRef`; value/band/cap come from the persisted signal; non-price topics return multiplier 1 (`market-advice.ts:525`) | source-verified |
| Observable — feed active and next action | Pass | `info.reads`/`info.pendingAdvice` (`observe.ts:4185-4220`); `advice_sale` opportunity when a fresh signal + inventory exist (`profit-opportunities.ts:622-632`); `adviceSignal` in the marketing plan view (`observe-views.ts:1984-1997`); stale-signal alert names `get_advice` (`observe-alerts.ts:3084-3096`); `buildDayPrompt` consumes `cachedObservation` (`providers/prompt.ts:497,523`) | source-verified |
| Recoverable | Pass | `STALE_ADVICE`/`UNKNOWN_ID` with `enablingTool:'get_advice'` (`info-advice.ts:292-301`, `observe-alerts.ts:3096`) | source-verified |
| Settled / durable | Pass — price quote authority stays in markets; signal only nudges within cap | `market-advice.ts:533-555`; `events-markets.md#Markets and prices` (engine-authoritative quote) | source-verified |
| Repeatable | Pass — signal delivered once per due request, idempotent by request id | `advanceAdviceNight:427-466` keys `deliveredSignals` by `signalRef` and removes delivered ids from pending | source-verified |

## Complete operational trace

- **Public tool / action and exact schema:** `get_advice` (`topic=price`, `sourceId`) stages a pending signal and returns `signalRef`, `dueAt`, `signalExpiry`, `capBps`, `decisionUsableAt` (`info-advice.ts:730-787`). `sell_spot` accepts `signalRef` and resolves it against state; its closed schema admits only references, never a value/band/multiplier (`markets-tool-sell-spot.ts:154-172`).
- **Registration and availability predicate:** `sellSpotToolEntries` registers `sell_spot` once at order 22, domain `markets`, phase `'E'` (evening close; `markets-tool-sell-spot.ts:124-131`), while `get_advice` is `'*'`. No placeholder or shadow entry.
- **Handler:** `info-advice.ts#get_advice:274-787` builds the staged request; `markets-tool-sell-spot.ts:128+` gates unknown/stale/wrong-crop references before any inventory or cash movement (`:154-180`), then applies the bounded multiplier (`:701-719`).
- **Engine mutation:** `advanceAdviceNight` (`market-advice.ts:355-482`, Night caller `finance-system.ts:185`) transitions pending → delivered signals; `sell_spot` settles inventory/cash at the engine quote adjusted by at most ±1% and records `adviceSaleMemo` provenance (`market-advice.ts:511-513`).
- **Scheduler / Night caller:** Night `advanceAdviceNight`; market report rhythm (`market-rhythm.ts#advanceMarketRhythmNight`) is a separate opt-in cadence that publishes report-day notices/opportunities. The terminal signal is advisory to that timing — no code couples the two as a hard gate, which matches the "advisory, never settlement authority" design.
- **Persisted state and invariants:** `deliveredSignals` bounded by `MAX_DELIVERED_ADVICE_SIGNALS` (`market-advice.ts:439-446`); `adviceSignalFresh` gates on `signalExpiry` (`:214`, `:504`); `adviceReadId` is one-way seeded (`info-state.ts`).
- **Observation or alert:** `get_advice` signal read (`:303-344`), observation `info` slice, `advice_sale` opportunity, stale-signal alert, and the daily provider prompt (`providers/prompt.ts#buildDayPrompt:497`) all surface the feed and its enabling tool.
- **Ledger and NAV settlement:** `sell_spot` posts the sale through the engine quote; the signal changes only the price multiplier inside the cap, never the grade/inventory math (stage 5 and `events-markets.md#Markets and prices`).
- **Exact source symbols:** `src/farmbench/tools/registry/info-advice.ts#get_advice:235-787` (`signalRef` staging `:648-665`, result `:730-787`); `src/farmbench/engine/market-advice.ts#advanceAdviceNight:355`, `#adviceSaleDecision:485`, `#adviceSalePriceMultiplier:521`, `#adviceBoundedMultiplier:533`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:sell_spot:128,154-180,701-719`; `src/farmbench/engine/observe.ts:4185-4220`; `src/farmbench/engine/profit-opportunities.ts:622-632`; `src/farmbench/engine/observe-views.ts:1984-1997`; `src/farmbench/engine/observe-alerts.ts:3084-3096`; `src/farmbench/providers/prompt.ts#buildDayPrompt:497`.
- **Evidence class:** source-verified; no runtime probe.

## Notes

- The "decision reach" is a bounded price nudge and an opportunity/alert, not an autonomous report-day timer. The prompt's stage-4 condition ("a real marketing decision such as a report-day sale timing") is met by the sell-side decision and its observability; a claim that the terminal *schedules* a report-day sale would not be source-verified.
- A tighter advice band means a narrower `errorBand` on the read and a more accurate staged signal value; the realized sale effect is still capped at 1% by `ADVICE_SALE_PRICE_CAP_BPS`.
