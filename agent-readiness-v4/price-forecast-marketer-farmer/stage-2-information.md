# Stage 2 — Information (v4)

## Intended behavior

`prompts/44` §3.2 requires advice sources with bias, rumour reliability and sensor/subscription noise reduction to reach the price signals the agent reads.

## Current state

**Works.** Paid advice, subscriptions and sensors charge real cash and lower noise (`src/farmbench/tools/registry/info-advice.ts:102-131,184-233`, PFM-13 fixed). **PFM-06 mostly FIXED:** `get_advice` now multiplies fidelity by `adviceQualityMultiplier(source.id)` — which folds in `adviceBiasScore`/`adviceConflictDiscount` (`src/farmbench/engine/info-network.ts:331-353`) — and by `adjustedRiskRate(1, info.knowledgeFlags)` (`:505-513`) at `info-advice.ts:173-185`; a comment names all four published signals. The v3 dead-helper finding is therefore closed at the fidelity layer.

**Broken/missing.** Price truth remains `marketPrice(market, marketCrop('corn'))` (`info-advice.ts:142-146`). The provider schema now exposes a `crop` key (probe) but the handler never reads it, so a caller asking for wheat silently gets corn. Source-verified, runtime crop probe not run in v4.

## Fix

Read `stringArgAny(input,'crop')` and pass `marketCrop(crop ?? 'corn')` to `marketPrice`; add a regression that `topic:'price' crop:'wheat'` quotes wheat.

## Verdict

Signal-quality coverage is now real; the remaining information gap is a silently ignored `crop` argument on price advice.
