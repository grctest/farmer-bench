# Stage 6 — Flag effect

**Question:** does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only with no live consumer?

**Docs:** `lat.md/information-programs.md#Advice and rumours` line 13 (`knowledgeFlagReduction` "prices what better information removes"), line 15 (`RumourItem` / reliability discussion), `lat.md/information-programs.md#Sensors and subscriptions` line 27 (the compact `info` slice is `settlementInput: false` advisory reading), `lat.md/public-api.md#API surface` (export reachability ≠ authority).

## What works — live caller chain (source-verified)

`knowledgeFlagReduction` is **not** export-only. Its full live chain is:

1. `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` → `attend_event.invoke` persists `knowledgeFlags` into `state.extendedSystems.infoNetwork` (lines 101–109).
2. `src/farmbench/tools/registry/info-advice.ts#get_advice.invoke` reads those flags and computes `fidelityMultiplier = clamp(0.15..1, sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier(source.id) × adjustedRiskRate(1, info.knowledgeFlags ?? []))` (lines 557–569).
3. `src/farmbench/engine/info-network.ts#adjustedRiskRate` folds each flag as `rate × (1 - knowledgeFlagReduction(flagId))` (lines 644–656); `knowledgeFlagReduction` reads `KNOWLEDGE_FLAG_REDUCTION` (0.15 resistance workshop, 0.25 grain rescue, 0.10 pesticide licence, 0.05 cdl renewal, 0.12 financial course; lines 626–642).
4. That multiplier tightens `adviceObservation`'s noise/value and coarse `errorBand` (lines 429–468, 598–603) and `publishedForecast` (line 608). `get_advice` reports `observationFidelity` (line 773).

So the flag produces a real, observable change in `get_advice` output. `knowledgeFlagReadout(s)` and `eventOfferReadouts` also surface the reduction number to the agent (`info-network.ts` lines 675–727; `observe.ts#buildObservation` lines 4153–4156).

Limit of that effect: `adviceObservation` publishes a band rounded to 0.25-unit buckets (`Math.ceil(bound * 4) / 4`, line 458) with a 0.15 floor (`MIN_ADVICE_ERROR_BAND_MULTIPLIER`, line 402), so a modest flag reduction can be invisible in the displayed `errorBand` even though the underlying `value` shifts. The `info` slice is explicitly `settlementInput: false`.

## What is broken or missing for an AI agent

- **No field risk rate or work-order decision reads a flag.** Grep for `knowledgeFlags`/`adjustedRiskRate`/`knowledgeFlagReduction` over `src/farmbench` finds consumers only in `info-events.ts`, `info-advice.ts`, `info-network.ts`, `observe.ts`, the Elysia observation projection and the public barrels/manifest. `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`, `src/farmbench/engine/safety-system.ts#safetyIncidentRate` and `src/farmbench/engine/agronomy.ts#pestPressureComponents` exist but take no flags. `KnowledgeFlagReadout.appliesTo` is the literal `'advice-fidelity'` (line 669) and its doc comment says "no field risk rate is adjusted by them" (lines 666–668). The prompt's suspicion is therefore **half-resolved**: a live consumer exists, but it is advisory-precision, not a risk-rate change.
- **The narrow decision-adjacent channel is advice-fidelity, not a flag effect.** A fresh price advice signal can move a `sell_spot` quote through `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` (lines 521–531), bounded to `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps (1%). Because the signal's fidelity was shaped by flags, a flag can indirectly nudge a sale — but that is "better advice", not the promised "reduced relevant risk rate", and it is capped to 1%.
- `lat.md/information-programs.md` line 13 and the `attend_event` description overstate the effect; `KnowledgeFlagReadout` and the dashboard disclose the truth. The agent can discover the honest classification by reading `appliesTo`, but only if it inspects the flag readout rather than the event catalogue.

## Fix

1. **Either** wire the flags into the risk authorities they name: pass `adjustedRiskRate(base, heldFlags)` into `crop-kill-gates.ts#evaluateCropKillGates`, `safety-system.ts#safetyIncidentRate` and `agronomy.ts#pestPressureComponents` (the flag ids already map to resistance, grain-rescue, pesticide-licence, CDL and finance themes), and publish the resulting risk change in `KnowledgeFlagReadout.appliesTo`; **or**
2. Keep the current behavior but make it honest and observable: set `attend_event`'s description and `lat.md/information-programs.md` line 13 to "tightens paid-advice fidelity only; does not change a field risk rate", and publish the pre/post `errorBand` (not just `observationFidelity`) in the `get_advice` result so the agent can see what it bought.
3. Avoid rounding the flag benefit away: disclose `errorBandBeforeFlag` next to `errorBandAfterFlag`, or reduce the 0.25 bucket for fidelity-driven bands.

**Evidence labels:** source-verified (file/symbol and grep-verified caller set); no runtime probe or fixed-seed dispatcher exercise was run.
