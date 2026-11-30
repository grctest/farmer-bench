# Findings and fixes — beneficial-insects-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### L-61-2

**Severity:** Low · **Stage:** 5

**Finding (source-verified; re-confirmed against current source).** `releaseGreenhouseBeneficials` increments a bare `beneficialReleases` integer capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD=6` (`greenhouse-climate.ts:454-470`); `greenhouseDiseaseFactor` reads it with no date and `advanceGreenhouseNight` never resets or decays it, so under-cover suppression persists indefinitely once bought and cannot be topped up.

**Current symbol.** `greenhouse-climate.ts#releaseGreenhouseBeneficials#greenhouseDiseaseFactor#advanceGreenhouseNight`; `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD`

**Fix (exact symbol).** Store dated greenhouse releases with a bounded window and derive the counter from active records each Night, matching the field model; reset on year rollover.

**Positive regression (proposed).** Suppression decays after the window and a new season needs fresh releases.

**Negative regression (proposed).** Greenhouses with no releases stay at factor 1; live climate behaviour otherwise unchanged.

Severity tally (open): Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-61-1 — resolved (source-verified).** Closed by: engine/agronomy.ts#fieldPestSuppression now takes a fourth `activePestIds` argument and forwards it to engine/beneficials.ts#cropRelevantBeneficialSuppression (agronomy.ts:509-527); the live settlement caller in engine/agronomy.ts#createAgronomySystem passes `[settledProfile.id]`.

Carried from the prior audit (still confirmed closed):
- **H-61-1:** `cropRelevantBeneficialSuppression` narrows to `cropRelevantPestIds(cropId)` and returns exactly 1 for a no-relevant/no-release crop (`beneficials.ts:320-342`); the catalog-wide minimum is gone.
- **M-61-2:** `observe.ts:300` publishes `BENEFICIAL_PROFILES`; `observe-alerts.ts:2079` publishes active releases.
- **M-61-3:** `releaseBeneficials` filters `isActiveBeneficialRelease` before the cap check (`beneficials.ts:139`).

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — beneficial-insects-farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| M-61-1 | Medium | 4, 7 | `fieldPestSuppression(field, cropIdOrClock, clock)` calls `cropRelevantBeneficialSuppression(field, cropId, effectiveClock)` with no 4th `activePestIds` argument (`agronomy.ts:451`), although the helper accepts and uses it (`beneficials.ts:324-335`). Settlement min-reduces over every crop-relevant guild, so a release can claim factor <1 for a guild with no active pressure; real quality gain is still proportional to actual damage, so this is a measurement/friction gap, not a dead path. | `agronomy.ts#fieldPestSuppression`; `beneficials.ts#cropRelevantBeneficialSuppression` | Pass the field's active pest ids into the helper at settlement and make the release tool's reported suppression use the identical narrowed function. | A release targeting an actively pressured guild improves quality; one targeting an absent guild reports factor 1. | A field with no release stays exactly 1; non-target guilds remain unsuppressed. |
| L-61-2 | Low | 5 | `releaseGreenhouseBeneficials` increments a bare `beneficialReleases` integer capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD=6` (`greenhouse-climate.ts:454-470`); `greenhouseDiseaseFactor` reads it with no date and `advanceGreenhouseNight` never resets or decays it, so under-cover suppression persists indefinitely once bought and cannot be topped up. | `greenhouse-climate.ts#releaseGreenhouseBeneficials#greenhouseDiseaseFactor#advanceGreenhouseNight`; `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` | Store dated greenhouse releases with a bounded window and derive the counter from active records each Night, matching the field model; reset on year rollover. | Suppression decays after the window and a new season needs fresh releases. | Greenhouses with no releases stay at factor 1; live climate behaviour otherwise unchanged. |

Severity tally: Medium 1, Low 1. Total 2.

## Now fixed / resolved (verified in current source)

- **H-61-1:** `cropRelevantBeneficialSuppression` narrows to `cropRelevantPestIds(cropId)` and returns exactly 1 for a no-relevant/no-release crop (`beneficials.ts:320-342`); the catalog-wide minimum is gone.
- **M-61-2:** `observe.ts:300` publishes `BENEFICIAL_PROFILES`; `observe-alerts.ts:2079` publishes active releases.
- **M-61-3:** `releaseBeneficials` filters `isActiveBeneficialRelease` before the cap check (`beneficials.ts:139`).
