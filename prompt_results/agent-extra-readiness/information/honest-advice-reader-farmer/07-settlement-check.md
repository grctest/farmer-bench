# Stage 7 — Settlement check

**Question:** compare advice against realized state at settlement; is hidden truth ever disclosed indirectly through a notice or alert?

## What works

- Delivered signals are produced on the Night pass by `src/farmbench/engine/market-advice.ts#advanceAdviceNight` (`market-advice.ts:355–482`), called live from `src/farmbench/engine/finance-system.ts:185` (import at line 49). Signals expire after `ADVICE_SIGNAL_FRESHNESS_DAYS = 3`, and expiry is checked by `adviceSaleDecision` (`market-advice.ts:485–508`).
- A fresh `price` signal can move a spot sale only via `adviceSalePriceMultiplier` (`market-advice.ts:521–555`), capped by `ADVICE_SALE_PRICE_CAP_BPS = 100` (1%) and consumed at `tools/registry/markets-tool-sell-spot.ts:703`. Basis/HTA decisions are bounded at `market-advice.ts:585–690` and consumed at `tools/registry/markets.ts:552`. A caller-supplied value never reaches settlement.
- Notices are non-disclosing: the stale-signal alert (`observe-alerts.ts:3092–3099`) and advice-expiry alerts (`info-state.ts#adviceAlerts:276–305`) name the signal/read, expiry and `get_advice` as enabling tool, never the concealed truth. `adviceSaleMemo` (`market-advice.ts:511–513`) echoes already-published `value±errorBand`.
- The `signalRef` branch of `get_advice` (`info-advice.ts:303–344`) re-publishes the same sanitized `observation.value`/`errorBand`, `truthObservedAt` (a **date**, from `PriceSignal.truthObservedAt`, `market-advice.ts:74–75`), and server-owned `capBps` — no raw `truth`.

## What is broken / missing for an agent

- **F3 (MEDIUM): the frost harvest gate consumes a provisional, non-decision-usable read.** `src/farmbench/tools/registry-work-orders.ts:1075–1106` scans `activeAdviceReads` for a `paid_weather_service` read with `minTempC` and blocks harvest with `FROST_RISK`. That read is written on the immediate call (`info-advice.ts:615–627`, `minTempC = weather.forecast.point.tMinC`) whose result explicitly says `decisionUsable: false` (`info-advice.ts:744`). The tool description and `lat.md/information-programs.md#Advice and rumours` state that only the delayed signal delivered at `dueAt` is decision-usable. The gate therefore lets hidden truth change a decision through a read the agent is told not to rely on, and it uses the raw forecast point rather than the delivered noisy signal. Fix: gate on the delivered frost signal with its `signalExpiry`, or publish the immediate read as `decisionUsable: true` and document both changes.
- **F4 (MEDIUM): heat advice is advisory-only despite the documented consumption claim.** `registry-work-orders.ts:1014–1040` builds `adviceSignalView` with `advisoryOnly: weatherSignal.topic === 'heat'` and computes `heatRisk`, but only `topic === 'storm' && value >= 1` returns a blocking `LIGHTNING_WINDOW` (`registry-work-orders.ts:1041–1057`). `info-advice.ts:273` and `lat.md/information-programs.md#Advice and rumours` both say the paid weather reads stage a decision-usable "storm/heat/frost" signal consumed by the work-order gate; heat never changes a decision. Fix: enforce heat through a blocking work-order code with an enabling tool, or amend the tool description and doc to say only storm is enforced.
- **F5 (LOW): paid records evict silently.** `.slice(-MAX_PENDING_ADVICE)` trims `adviceRequestKeys`, `pendingAdviceRequests` and `weatherSignalRequests` (`info-advice.ts:707–722`), and `advanceAdviceNight` trims `deliveredSignals` to `MAX_DELIVERED_ADVICE_SIGNALS = 24` (`market-advice.ts:439–446`). Cash/hours were already charged but a staged/delivered signal can vanish with no notice naming the lost `signalRef`.

## Evidence / live-caller chain

- `finance-system.ts:185` → `advanceAdviceNight` → `deliveredSignals`; `markets-tool-sell-spot.ts:703` → `adviceSalePriceMultiplier`; `registry-work-orders.ts` → `adviceSaleDecision`/`activeAdviceReads` → `FROST_RISK`/`heatRisk`. All source-verified.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.
