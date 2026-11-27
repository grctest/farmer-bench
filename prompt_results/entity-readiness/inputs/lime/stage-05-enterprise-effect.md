# Stage 05 — Interaction with the enterprise — lime

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Effect reaches yield/quality | source-verified | agronomy.ts:1510; nutrient-demand.ts:760; yield.ts |
| Dependent reads consume persisted truth | source-verified | soil fields are read by `nutrientSufficiency`/`phQualityFactor` from `field.soil` |

## Trace

- `phQualityFactor(field.soil.ph)` is consumed in `agronomy.ts:1510` and `nutrient-demand.ts:760`, so the lime-driven pH change reaches crop quality and demand through the persisted soil field.
- No caller label can substitute for the persisted soil value at these call sites.

No runtime probe.
