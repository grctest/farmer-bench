# Stage 3 — Suppression math and the live seam (`lacewing`)

**Verdict: Fully functional (source-verified).** The suppression seam is live and reaches harvest settlement. The stale claim that `beneficialFieldFactor` is a dead read-only scouting helper is **not** repeated.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `beneficialSuppression` defined | `beneficials.ts:345-368` | source-verified | strongest active efficacy; `max(MIN_SUPPRESSION, round((1−e)×1000)/1000)` → `0.700` |
| Reached by settlement helper | `agronomy.ts:320-342#cropRelevantBeneficialSuppression` | source-verified | calls `beneficialSuppression` per relevant pest, takes `Math.min` |
| Reaches `fieldPestQuality` | `agronomy.ts:441-453#fieldPestSuppression` → `agronomy.ts:1166-1170` | source-verified | settlement passes suppression into `fieldPestQuality` |
| `beneficialFieldFactor` shares the math | `beneficials.ts:268-288` | source-verified | with `pestId` supplied it calls `beneficialSuppression` directly; callers are `scout_field` (`field-work.ts:463`) and `activeBeneficialReleaseView` (`beneficials.ts:260`) — not `agronomy.ts` |
| Provenance visible | `catalog/provisional.ts:856`, `source-register.ts:1392` | committed-artifact | band row exists; `beneficialProvenanceId` has **no callers** (BEN-07) |

## Complete trace

Harvest: `agronomy.ts#fieldPestQuality` ← `fieldPestSuppression` ← `cropRelevantBeneficialSuppression(field, cropId, clock)` ← `beneficialSuppression(field, pestId, clock)` ← active releases filtered by `isActiveBeneficialRelease` ← `BENEFICIAL_PROFILES.lacewing.efficacy`. Scouting: `scout_field` → `beneficialFieldFactor(field, clock, profile.id)` → `beneficialSuppression` (same numeric seam). Ledger/NAV not part of this stage.

**Now-resolved:** prior finding that the seam is advisory-only is resolved — `cropRelevantBeneficialSuppression` is a live settlement input. Remaining BEN-05 is a narrow documentation misnaming in `lat.md/precision-agronomy.md:55` (names `beneficialFieldFactor` where settlement uses `cropRelevantBeneficialSuppression`), not a dead seam.
