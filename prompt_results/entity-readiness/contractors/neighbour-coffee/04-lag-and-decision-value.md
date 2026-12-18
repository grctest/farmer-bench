# Stage 4 - Lag and decision value

**Question:** is advice read on day D only usable from day D+1, and does an agent acting on stale advice
get a different, observable outcome from one that waits for the lag?

**Run record:** seed `farmbench-audit-neighbour-coffee-2026`, ruleset `realism_v1`, opening scenario
`standard`, horizon 365 days / 1,460 ticks. **Runtime not re-probed** - the delivery-day reasoning below
is from the phase clock and the Night caller, not from a live dispatcher probe.

## Evidence matrix

| # | Gate / check | Expected | Observed in current source | Class | Verdict |
|---|---|---|---|---|---|
| 1 | Effective: pending request is delayed | dueAt = D + published lag | `src/farmbench/engine/market-advice.ts#makePendingAdviceRequest`: `dueAt = addInfoDays(current, lagDays)`; for `neighbour_coffee` lagDays = `advisedLagDays(1, ...)` = 1 | source-verified | Pass for market topics |
| 2 | Effective: every supported topic is delayed | all 13 topics | `pending` is staged only for `isAdviceTopic` topics (price, yield, basis, hta, options, supply_shock, buyer_reputation); `weatherPending` only for `source.id === 'paid_weather_service'`; `equipment` stages nothing. For `neighbour_coffee` the weather, heat, cold, storm, frost and equipment reads never get a signal | source-verified | **Fail - NC-10** |
| 3 | Effective: immediate read is not usable | `decisionUsable: false` | every paid read returns `decisionUsable: false`; only a delivered `signalRef` resolves at a rail | source-verified | Pass |
| 4 | Effective: delivered signal is usable | `signalRef` resolves after dueAt | `advanceAdviceNight` (Night finance pass) writes `deliveredSignals[signalRef]`; `adviceSaleDecision` resolves it while fresh | source-verified | Pass for staged topics |
| 5 | Effective: first use is on day D+1 | dueAt itself | delivery happens in the Night pass *of* dueAt, and Night is non-interactive, so the first interactive use is the morning of D+2; the tool publishes `decisionUsableAt: dueAt` | source-verified | **Off by one - NC-20** |
| 6 | Observable: stale advice is refused, not priced | specific code | `get_advice` returns `STALE_ADVICE` with `adviceReadId`, `expiresAt`, `enablingTool`; `sell_spot`, `sign_marketing_contract` and work-order creation return `STALE_ADVICE`/`UNKNOWN_ID` before any cash moves | source-verified | Pass |
| 7 | Observable: waiting changes the outcome | stale vs fresh differ | a stale reference is rejected before settlement; a fresh price signal enters `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` at `sell_spot` (cap 100 bps), a fresh basis signal feeds `#adviceBasisLockDecision`, and a fresh HTA signal feeds `#adviceHtaDecision` | source-verified | Pass (source-verified) |
| 8 | Effective: decision value is real | settlement consumes persisted truth | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` computes `effectivePrice = baseEffectivePrice * advicePriceMultiplier`; `sign_marketing_contract`/`price_hta` consume basis/HTA decisions | source-verified | Pass |
| 9 | Effective: decision value is bounded | engine-owned cap | `ADVICE_SALE_PRICE_CAP_BPS = 100`; `adviceBoundedMultiplier` clamps drift to +/- cap; basis is clamped to `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu` = 50 cents/bu times accuracy | source-verified | Pass |
| 10 | Effective: work-order weather gate uses the signal | any staged storm/heat signal | `src/farmbench/tools/registry-work-orders.ts` consumes `storm`/`heat` signals by `signalRef`, but the frost harvest gate reads only `adviceReads` with `sourceId === 'paid_weather_service'`; a `neighbour_coffee` weather read is never consulted | source-verified | Partial - by design for the frost gate, but see NC-10 |
| 11 | Repeatable: a second season proves lag | second year | `dueAt`/read ids include `yearIndex`, so year-2 requests are distinct; nothing clears `adviceOwnerHoursToday` at the year boundary | source-verified | Not verifiable at runtime; NC-04 blocks a second season after 64 cumulative reads |

## Full trace

- **Public tool / action and exact schema:** `get_advice` with `source`/`topic`/`crop_id`; later
  `signalRef`; closed schema (stage 1).
- **Registration and availability predicate:** one entry, phase `'*'`.
- **Handler:** `info-advice.ts` - `makePendingAdviceRequest` for market topics, the
  `paid_weather_service` branch for weather, immediate `AdviceRead` for all.
- **Engine mutation:** `market-advice.ts#makePendingAdviceRequest`, `#advanceAdviceNight`,
  `#adviceSaleDecision`, `#adviceSalePriceMultiplier`, `#adviceBoundedMultiplier`,
  `#adviceBasisLockDecision`, `#adviceHtaDecision`.
- **Scheduler / Night caller:** `src/farmbench/engine/finance-system.ts:185` in the Night composer;
  rails in `sell_spot`, `sign_marketing_contract`, `price_hta`, `createOperationWorkOrder`.
- **Persisted state and invariants:** `pendingAdviceRequests`, `weatherSignalRequests`,
  `deliveredSignals`, `lastPriceSignal` on `extendedSystems.infoNetwork`; bounded by
  `MAX_PENDING_ADVICE` (24) and `MAX_DELIVERED_ADVICE_SIGNALS` (24); partially validated (NC-18).
- **Observation / alert:** `buildObservation` publishes `pendingAdvice` with `dueAt`, cost and owner
  hours; `observe-alerts.ts` raises stale-read and stale-signal alerts naming `get_advice`.
- **Ledger / NAV settlement:** the signal changes the settled sale price or contract term within its
  cap; no separate posting.
- **Exact source symbols:** `src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS`,
  `#ADVICE_SALE_PRICE_CAP_BPS`, `#MAX_PENDING_ADVICE`, `#MAX_DELIVERED_ADVICE_SIGNALS`;
  `src/farmbench/engine/info-state.ts#addInfoDays`, `#infoNotExpired`.
- **Evidence class:** source-verified; runtime delivery day not re-probed.

## Assessment

**Partial.** For the seven market topics the lag is real, the immediate read is honestly provisional,
stale references are refused, and waiting produces a bounded, settlement-relevant signal. For
`neighbour_coffee` the weather and equipment reads (6 of 13 topics) can never become decision-usable:
the read is permanently `decisionUsable: false` and no signal is ever staged (NC-10). Even for staged
topics the advertised due day is one interactive day earlier than reality because delivery happens in
that day's Night pass (NC-20).
