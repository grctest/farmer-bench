# Stage 05 — Interaction with the enterprise — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Effect reaches yield/quality | source-verified | agronomy.ts:1510; nutrient-demand.ts:760; yield.ts |
| Dependent reads consume persisted truth | source-verified | soil fields are read by `nutrientSufficiency`/`phQualityFactor` from `field.soil` |

## Trace

- `applyNutrients` updates `field.soil` N/P/K; `nutrientSufficiency(actual, potential)` and the beta uptake curve draw from that persisted pool, so a claimed application that did not settle cannot raise yield.
- No caller label can substitute for the persisted soil value at these call sites.

No runtime probe.
