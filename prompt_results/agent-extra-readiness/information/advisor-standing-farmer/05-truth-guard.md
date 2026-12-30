# 05 — Truth guard

## Question

Is the engine's hidden `truth` field absent from every published advice payload?

## Result: PASS

## Source chain

- Internal truth is computed inside `market-advice.ts` (e.g. `truth: marketPrice(market, crop)`, `truth: score`, `truth: price` branches around lines 300-340) and consumed by `adviceObservation`.
- `src/farmbench/engine/info-network.ts#adviceObservation` (line 432) accepts `truth` as an argument and returns an `AdviceObservation` (`info-network.ts:412`) containing only `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`. It never copies `truth` into the result, and the published error band is derived only from published accuracy/bias and the rounded reported value (`info-network.ts:450-465`), never the realized noise draw.
- `get_advice` returns the observation from `adviceObservation` (`info-advice.ts:636`, `:800`) and the delivered signal path reads `signal.observation.value` / `.errorBand` (`info-advice.ts:359-372`).
- The only "truth"-adjacent published field is `truthObservedAt` on delivered price signals: a *timestamp* (`observedAt` flip), not the hidden value (`info-advice.ts:365`).

## Runtime probe (seed 1)

`probes/probe-standing-advice.seed1.ts` recursively walks every key of the `get_standing`, free `get_advice`, `get_info_network`, paid `crop_consultant` price read, and `buyer_reputation` read payloads looking for a key named `truth`. All lists are empty:

```
"truthKeyHits": { "standing": [], "freeAdvice": [], "infoNetwork": [], "paidAdvice": [], "buyerReputationAdvice": [] }
```

The paid price read publishes `observation: { value: 518, errorBand: 134.75, accuracy: 0.86, bias: 0.12, conflictOfInterest: true }` — no truth numeric.

## Residual risk

The internal observation *does* use request-day truth to compute `value`, so `value ± errorBand` is a noisy estimate of truth by design; the published band is a coarse 0.25-bucket scale, not a guaranteed bound (`info-network.ts:410`). That is the documented behaviour and does not leak the truth field itself.

## Fix

None required. Keep any future standing-weight change inside the published-parameter band so the truth guard stays intact (`findings-and-fixes.md` F1).

