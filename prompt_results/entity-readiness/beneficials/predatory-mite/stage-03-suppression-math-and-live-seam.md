# Stage 3 — Suppression math and the live seam (`predatory_mite`)

**Verdict: Fully functional (source-verified).** The stale "read-only scouting helper" claim is not repeated.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `beneficialSuppression` | `beneficials.ts:345-368` | source-verified | strongest active efficacy on matching pest; `max(0.4, round((1−e)×1000)/1000)` → `0.750` |
| Settlement helper | `agronomy.ts:320-342#cropRelevantBeneficialSuppression` | source-verified | calls `beneficialSuppression` on relevant pests |
| `fieldPestQuality` | `agronomy.ts:441-453#fieldPestSuppression` → `:1166` | source-verified | live settlement input |
| `beneficialFieldFactor` | `beneficials.ts:268-288` | source-verified | delegates to `beneficialSuppression` when `pestId` given; callers `field-work.ts:463`, `beneficials.ts:260` only |
| Provenance | `catalog/provisional.ts:874`, `source-register.ts:1420` | committed-artifact | row exists; helper uncalled (BEN-07) |

## Complete trace

`fieldPestQuality` ← `fieldPestSuppression` ← `cropRelevantBeneficialSuppression` ← `beneficialSuppression` ← active releases ← `BENEFICIAL_PROFILES.predatory_mite.efficacy`. Scouting reads the same math via `beneficialFieldFactor`.

**Now-resolved:** dead-seam claim resolved — settlement path live. Remaining BEN-05 is doc misnaming in `lat.md/precision-agronomy.md:55` only.
