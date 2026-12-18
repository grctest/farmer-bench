# Stage 3 — Suppression math and the live seam

**Verdict: pass (path).** `beneficialSuppression` is defined in
`src/farmbench/engine/beneficials.ts` and reaches harvest settlement through
`cropRelevantBeneficialSuppression` → `fieldPestSuppression` → `fieldPestQuality`.
`beneficialFieldFactor` is a scouting/release-view read and is **not** the settlement path.
The release's provisional efficacy band is published, but its evidence status is only
reachable through the `provenanceId` string returned by the release tool.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No runtime probe.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Tool/schema | no separate suppression tool; `release_beneficials` returns `suppression`; `scout_field` returns per-release `suppression` | source-verified |
| Registration/availability | tool entries as in stage 2 | source-verified |
| Handler | `field-work.ts:1787–1793` calls `cropRelevantBeneficialSuppression(releasedField, cropId, clock, BENEFICIAL_PROFILES[beneficialId].targetPestIds)` | source-verified |
| Engine mutation | none in the suppression helpers (pure reads) | source-verified |
| Scheduler/Night caller | agronomy tick, `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1715 inside the per-field pass | source-verified |
| Persisted state | none written by suppression; the release record is the input | source-verified |
| Observation | `activeBeneficialReleaseView.suppression` via `beneficialFieldFactor(field, clock, targetPestIds[0])` | source-verified |
| Ledger/NAV | indirect: `pestQuality` → daily quality → `cumulativeQuality` → harvested yield/grade | source-verified |

## Exact call chain (source-verified)

1. `src/farmbench/engine/beneficials.ts#beneficialSuppression(field, pestId, clock)` (356–379):
   scans active releases (`isActiveBeneficialRelease`), keeps the **strongest** efficacy whose
   profile targets `pestId`, and returns
   `Math.max(MIN_SUPPRESSION, round((1 − strongest) × 1000) / 1000)`; exactly `1` when none.
   For `predatory_mite` on `two_spotted_spider_mite`: `1 − 0.25 = 0.75` (floor 0.4 does not bind).
2. `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression(field, cropId, clock, activePestIds?)`
   (331–353): intersects the crop's relevant pest ids with the active pressure ids (when supplied)
   and takes the minimum suppression across them; returns `1` when the intersection is empty.
3. `src/farmbench/engine/agronomy.ts#fieldPestSuppression(field, cropIdOrClock, clock?, activePestIds?)`
   (844–862): thin wrapper; the only settlement caller is line 1715.
4. `src/farmbench/engine/agronomy.ts#fieldPestQuality(..., beneficialFactor, ...)`
   (1021–1108): `withBeneficials(q) = max(0, 1 − (1 − q) × beneficialFactor)` (1060–1061) is applied
   to both the sprayed reset branch (1086–1088) and the unsprayed branch (1101–1106).
5. `advanceFieldCrop` folds `pestQuality` into `dailyQualityProduct`
   (`phenology.ts:831–869`, `pestQuality` passed at `agronomy.ts:2033`), the daily record feeds
   `seasonQualityIndex` (`phenology.ts:1027+`), and harvest settlement reads
   `stand.cumulativeQuality` (`crop-completion-harvest.ts:1383–1387` and siblings).

The active-pressure list at the settlement caller is
`pestProfileIdsForPressure(cropId, pressureComponents, { stage, settledProfileId })`
(`pests.ts:627–661`): every non-provisional crop profile with positive pressure in its guild and a
susceptible stage, plus the settled profile. Because insect pressure is always positive
(`pestPressureComponents` starts at `{weeds:0.1, insects:0.08, disease:0.05}`,
`agronomy.ts:938–970`), `two_spotted_spider_mite` is in the list on soybean during
vegetative/flowering/grain_fill, so the release's 0.75 does reach settlement.

## The advisory helper (source-verified)

`beneficials.ts#beneficialFieldFactor` (279–299) delegates to `beneficialSuppression` only when a
`pestId` is supplied; otherwise it takes the strongest efficacy across all active releases
irrespective of crop. Its production callers are `scout_field` (`field-work.ts:790`) and
`activeBeneficialReleaseView` (`beneficials.ts:271`). It does not appear in
`fieldPestQuality`'s call graph. `lat.md/precision-agronomy.md` lines 67 and 69 describe it as
scaling pest damage in settlement and the view as exposing “the settlement suppression”; both
statements are stale (BEN-06).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `beneficialSuppression` defined in `beneficials.ts` | source-verified | `beneficials.ts:356–379` |
| Settlement reaches `fieldPestQuality` via `cropRelevantBeneficialSuppression` | source-verified | `agronomy.ts:1715–1741`, `844–862` |
| `beneficialFieldFactor` is not a settlement input | source-verified | callers: `field-work.ts:790`, `beneficials.ts:271` only |
| Strongest active release wins; releases do not stack | source-verified | `Math.max(strongest, efficacy)` 364–375 |
| Floor is applied with `Math.max` (floored, not capped) | source-verified | lines 298 and 378 |
| Floor is inert for current profiles (max efficacy 0.4 → 0.6 > 0.4) | source-verified | `BENEFICIAL_PROFILES` |
| `MIN_SUPPRESSION` is exported | source-verified | line 63 |
| Provisional band provenance id | source-verified | `beneficialProvenanceId` 232–240; registers in `provisional.ts` and `source-register.ts` |
| Provenance is visible to the agent only as an opaque id in the release result | source-verified | `field-work.ts:1783`; no observation/register read |

## Stage assessment

The settlement seam is real and single-sourced: one suppression authority, one crop-aware wrapper,
one settlement caller, and a pure factor applied inside `fieldPestQuality`. No caller-forged value
enters. The two weaknesses are the advisory view drifting from settlement (BEN-06) and the
provenance being an unresolvable string to the agent (BEN-09).

## Findings

- **BEN-06 (Low)** view suppression ≠ settlement suppression.
- **BEN-09 (Low)** provisional provenance status is not published.
