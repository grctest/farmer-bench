# Stage 3 — Suppression math and the live seam (`parasitic_wasp`)

**Verdict: Fully functional (source-verified).** The stale "read-only scouting helper" claim is not repeated.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `beneficialSuppression` | `beneficials.ts:345-368` | source-verified | strongest active efficacy on matching pest; `max(0.4, round((1−e)×1000)/1000)` → `0.600` |
| Settlement helper | `agronomy.ts:320-342#cropRelevantBeneficialSuppression` | source-verified | calls `beneficialSuppression` |
| `fieldPestQuality` | `agronomy.ts:441-453#fieldPestSuppression` → `:1166` | source-verified | live settlement input |
| `beneficialFieldFactor` | `beneficials.ts:268-288` | source-verified | delegates to `beneficialSuppression` when `pestId` given; callers `field-work.ts:463`, `beneficials.ts:260` only |
| Provenance | `catalog/provisional.ts:865`, `source-register.ts:1406` | committed-artifact | row exists; helper `beneficialProvenanceId` uncalled (BEN-07) |

## Complete trace

`fieldPestQuality` ← `fieldPestSuppression` ← `cropRelevantBeneficialSuppression` ← `beneficialSuppression` ← active releases ← `BENEFICIAL_PROFILES.parasitic_wasp.efficacy`. Scouting reads the same math via `beneficialFieldFactor`.

**Now-resolved:** dead-seam claim resolved — the settlement path is live. Remaining BEN-05 is misnaming in `lat.md/precision-agronomy.md:55` only.
