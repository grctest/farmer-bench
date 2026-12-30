# Stage 8 — Beneficial and wildlife interaction

**Status: Fully functional (source-verified).** The live suppression path is
`cropRelevantBeneficialSuppression`/`beneficialSuppression`; `beneficialFieldFactor` is an advisory
scouting helper; `wildlifeFieldFactor` is an opt-in trailing factor.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lady beetles / lacewings target `soybean_aphid` | `beneficials.ts:20-43` (`targetPestIds`), efficacy 0.35 / 0.30, costs 1,800¢ / 2,200¢ per acre | source-verified |
| Live suppression path | `agronomy.ts:880-884` `fieldPestSuppression` → `cropRelevantBeneficialSuppression` (`beneficials.ts:464`) passed to `fieldPestQuality` | source-verified |
| Suppression floor | `MIN_SUPPRESSION = 0.4` (`beneficials.ts:46`); `beneficialSuppression` (`:489`) | source-verified |
| `beneficialFieldFactor` is advisory | used by `field-work.ts:799` scouting read | source-verified |
| Release ledger | `releaseBeneficials` (`beneficials.ts:132-215`) posts `crop_protection`/`cash`, decrements `beneficial:` lot | source-verified |
| Caps | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`; active-only count; `beneficialReleasedToday` duplicate guard | source-verified |
| Broad-spectrum insecticide kills releases | `crop-operations.ts:1155-1163` | source-verified |
| Wildlife interaction | `wildlifeFieldFactor` (`wildlife.ts:595`) trailing multiplicative factor in `fieldPestQuality`; returns 1 when the seam is absent | source-verified |
| Wildlife alert | `wildlifeAlerts` with `crop_damage` complaint kind | source-verified |

## Trace

- **Public tool/action:** `release_beneficials` (order 1876, `field_work`, `M/A/E`, schema fallback,
  `REQUIRED_TOOL_ARGS` fieldId/beneficialId).
- **Handler:** `field-work.ts:1882-1955` → `releaseBeneficials`.
- **Engine mutation:** `field.beneficials` records, ledger, inventory decrement.
- **Night caller:** `fieldPestQuality` receives `fieldPestSuppression(...)` at `agronomy.ts:1764`.
- **Persisted state:** `FieldState.beneficials` (active release records).
- **Observation:** `fieldDecisionProjection.beneficialReleases` (via `activeBeneficialReleaseView`),
  beneficial expiry alerts (`observe-alerts.ts:1380`).
- **Ledger/NAV:** `crop_protection` debit / `cash` credit once per release; inventory decrement.
- **Invariants:** no dedicated; active predicate is `isActiveBeneficialRelease`.

## Assessment

A `lady_beetle` release on soybean reduces aphid damage (beneficial factor 0.65, floored at 0.4).
The interaction with wildlife is additive via `withWildlife(quality) = quality * wildlifeFactor`;
without the wildlife seam the factor is exactly 1 (no hidden effect). `beneficialFieldFactor` is
correctly treated as advisory in the scout read, not as settlement.

No defect found beyond the shared F-01 settlement gap (that is the harvest band, not suppression).
