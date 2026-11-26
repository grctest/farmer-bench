# Stage 2 — What the analyst actually does versus what it only records

## Stage verdict

**Not functional.** The paid read produces a noisy scalar with a published error band, but no persisted decision-usable signal, no price-spike/supply-shock/basis/HTA/options content, and no downstream consumer. It is a priced message, not a marketing decision.

## Persona question

After paying 50,000¢ and applying 0.60 accuracy / 0.10 bias, does a report change a sell/hold decision in code, or only display a label? Does the analyst supply forecasts, price-spike and supply-shock guidance, basis/HTA/options advice, and buyer-reputation guidance?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` paid branch `src/farmbench/tools/registry/info-advice.ts:84-102` (free) and `:103-273` (paid); `source`, `topic` in fallback schema | source-verified |
| Registration / availability predicate | Single `infoAdviceToolEntries` entry `registry.ts:124`, phase `*` `info-advice.ts:51` | source-verified |
| Handler | Truth selection `:142-154`; noise/fidelity `:155-204`; observation `:204`; result `:254-271` | source-verified |
| Engine mutation | Only `ledger`, `finance.cashCents`, `wellbeing.workedHoursToday`, `infoNetwork.adviceVisits` `:205-252`; no signal field | source-verified |
| Scheduler / Night caller | No advice tick system (`tick.ts:26-43`); no pending artifact resolved at Night | source-verified |
| Persisted state + invariants | `infoNetwork` seam `src/farmbench/engine/state/types.ts:226-236` has `adviceVisits`, `subscriptions`, `knowledgeFlags` but no last signal; invariant hub has no advice field | source-verified |
| Observation / alert | `AdviceObservation` shape `info-network.ts:274-287` (`value`, `errorBand`); `sales.marketing.adviceSignal` is metadata `observe-views.ts:919-951`; no `informationSignals` slice in `buildObservation` (`observe.ts:1669-1904`) | source-verified |
| Ledger / NAV settlement | Fee posts once per call `info-advice.ts:205-224`; no sale value derived from advice | source-verified |
| Exact source symbols | `adviceObservation`, `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `adjustedRiskRate`, `marketPrice`, `marketCrop`, `spotQuoteForLot` | source-verified |

## Full trace

**Public tool / action and exact schema.** Same `get_advice` entry as stage 1. The paid branch is selected by a non-empty `source` (or `sourceId`/`source_id`) string (`info-advice.ts:56,84`). `topic` defaults to `'price'` (`:142`).

**Registration and availability predicate.** Unchanged from stage 1: one entry, phase `*`, provider-visible. **Exposed/reachable: pass.**

**Handler.** Truth is selected as: `topic === 'price'` → `marketPrice(market, marketCrop('corn'))`; `topic === 'yield'` → sum of `cropStand.cumulativeQuality * acres`; otherwise `state.finance.cashCents / 100` (`:143-154`). The seeded noise uses the `advice` RNG stream keyed by day/year/phase/source (`:187-203`), scaled by a fidelity multiplier that multiplies `sensorMultiplier`, `subscriptionMultiplier`, `adviceQualityMultiplier(source.id)` and `adjustedRiskRate(1, knowledgeFlags)` (`:176-185`). For the analyst, `adviceQualityMultiplier` = `adviceBiasScore(0.6, 0.1)` = 0.5 × conflict discount 1 = 0.5 (`info-network.ts:331-358`). `adviceObservation` then computes `value = truth*(1+0.1) + noise*(1-0.6)*|truth|` and a coarse `errorBand` from published parameters only (`info-network.ts:297-328`). So the 0.60/0.10 draw **does** degrade a low-quality report into a noisier, upward-biased number — that part is real and source-verified.

**Engine mutation.** The handler returns a new state with: ledger posting (`:205-224`), `finance.cashCents` refreshed from the ledger (`:230-233`), `wellbeing.workedHoursToday` increased by 0.25 (`:236-244`), and `infoNetwork.adviceVisits` incremented (`:245-250`). **There is no stored observation value, no direction, no decision record, and no `lastPriceSignal`** — repo-wide search for those names finds none. The returned `data.observation` (`:270`) lives only in the tool envelope.

**Scheduler / Night caller.** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) contains no advice/info system; `runTick` (`:80-106`) advances the clock and runs the 16 systems, then asserts invariants. No Night pass resolves a pending analyst request because none is ever queued. The 1-day lag is therefore not simulated (stage 4). `market-rhythm.ts#MARKET_REPORTS` / `reportStepBps` (`:17,60`) and `supply-shocks.ts#supplyShockPriceMultiplier` (`:109`) do create real price steps/shocks, but nothing connects them to the analyst's output; `submit_forecast` (`info-economy.ts:1021-1146`) records the *agent's own* forecast and explicitly "never changes farm physics."

**Persisted state and invariants.** `ExtendedSystemsState.infoNetwork` (`state/types.ts:226-236`) stores `adviceVisits`, `subscriptions`, `knowledgeFlags` and forecast date markers; no signal. `assertStateInvariants` has no advice field to validate, so nothing can become stale or invalid because advice was never stored.

**Observation / alert.** `AdviceObservation.value` is a single number in the same units as the chosen truth (price in cents/bu, yield sum, or cash/100) plus `errorBand`, `accuracy`, `bias`, `conflictOfInterest` (`info-network.ts:274-287`). There is no forecast horizon, no direction label, no spike/shock/basis/HTA/options field, and no buyer-reputation field. `buildObservation` has no `informationSignals`/`rumours`/advice-value field; the only advice-adjacent slice is the static metadata described in stage 1.

**Ledger / NAV settlement.** The 50,000¢ fee reduces cash and NAV (stage 10), but no sale path references the observation: `sell_spot` settles through `spotQuoteForLot` (`markets.ts:585-620`) and `counterpartySalePriceCents`/`settledLotPriceCents` (`market-sale-paths.ts`), both engine-state derived. A low-quality report therefore changes no executed sale.

**Unsupported topics are silently mislabeled.** Any `topic` other than `'price'` or `'yield'` falls through to `cashCents/100` (`:154`) and is returned as if it were analyst advice. Asking `topic='basis'`, `'hta'`, `'options'`, `'supply_shock'`, `'price_spike'` or `'buyer_reputation'` yields a meaningless cash-derived scalar with an accuracy/bias band — materially misleading (MA-04).

## Positive and negative regression scenarios

- **Positive (target state):** Buy an analyst price read on day D; assert a persisted `lastPriceSignal` with value/errorBand/observedDay/expiresAt; execute `sell_spot` with a decision reference; assert the ledger memo records the signal basis and the sale timing differs from the naive control under a fixed seed.
- **Negative (current truth, must be proven absent):** Buy an analyst read, then assert no state field contains its `value`; assert no sale handler reads advice state; call `get_advice topic='basis'` and assert the returned `value` equals `cashCents/100` rounded with bias/noise (not a basis value) — this is the regression that flags MA-01/MA-04 until fixed. After the fix, a stale or absent signal must be rejected at the sale path.

## Stage findings

MA-01 (Critical — paid advice never reaches a decision), MA-04 (High — advertised content absent / unsupported topics mislabeled), MA-06 (Medium — signal not observable as consumed truth).

## Historical note

`agent-sales-readiness-v2/advice-rumour-price-signal-farmer/findings-and-fixes.md` F-01 ("signals never reach a sale") is confirmed still present in current source. **historical** ID preserved; current status **source-verified**.
