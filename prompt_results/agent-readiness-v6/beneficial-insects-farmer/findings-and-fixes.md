# Findings and fixes — beneficial-insects-farmer

Current-source snapshot; fixes and regressions are proposed, not applied or executed. Every claimed gap was re-verified against current source.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| M-61-1 | Medium | 4, 7 | `fieldPestSuppression(field, cropIdOrClock, clock)` calls `cropRelevantBeneficialSuppression(field, cropId, effectiveClock)` with no `activePestIds`, although that helper accepts a 4th narrowing argument. Settlement therefore min-reduces over every crop-relevant guild, so a release can report a suppression factor for a guild with no active pressure. The real quality gain remains proportional to actual damage, so this is a measurement/friction gap rather than a dead path. | src/farmbench/engine/agronomy.ts#fieldPestSuppression (lines 441-453, caller at 1166); src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression#cropRelevantPestIds#beneficialSuppression | Pass the field's active pest ids from the pest-pressure read used in the same quality call into `cropRelevantBeneficialSuppression` at settlement, and make the release tool's reported `suppression` use the identical narrowed function. | A release targeting an actively pressured guild improves quality; one targeting an absent guild reports factor 1. | A field with no release stays exactly 1; non-target guilds remain unsuppressed. |
| L-61-2 | Low | 5 | `releaseGreenhouseBeneficials` increments a bare `beneficialReleases` integer capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, and `greenhouseDiseaseFactor` reads it with no date, persistence or year reset, so under-cover suppression persists indefinitely once purchased and then cannot be topped up. | src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials#greenhouseDiseaseFactor#advanceGreenhouseNight; src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD | Store dated greenhouse releases with a bounded window and derive `beneficialReleases` from active records each Night, matching the field model; reset on year rollover. | Disease suppression decays after the window and a new season needs fresh releases. | Greenhouses with no releases stay at factor 1; live climate behaviour otherwise unchanged. |

Severity tally: Medium 1, Low 1. Total 2.

## Now fixed / resolved since the prior deliverable (verified in current source)

- **H-61-1 (catalog-wide minimum):** `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` now narrows to `cropRelevantPestIds(cropId)` and returns exactly 1 when no relevant guild; the catalog-wide minimum is gone.
- **M-61-2 (no discovery):** `src/farmbench/engine/observe.ts` publishes `BENEFICIAL_PROFILES` in `buildObservation` and active releases in the field projection.
- **M-61-3 (expired releases exhausting cap):** `releaseBeneficials` filters `isActiveBeneficialRelease` before checking `MAX_BENEFICIAL_RELEASES_PER_FIELD`.
