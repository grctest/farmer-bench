# Findings and fixes - lady beetle (`lady_beetle`)

All findings are **source-verified** from the current tree; none is runtime-probed. Prior ids BEN-L1, BEN-L3 and BEN-L4 are retained for continuity; the prior BEN-L2 evidence gap is carried as BEN-M4.

Counts: **1 High, 4 Medium, 6 Low, 0 Critical.**

---

## BEN-H1 - Consumed input lot stays at quantity 0 with full value (High)

- **Evidence (source-verified):** `src/farmbench/engine/beneficials.ts#releaseBeneficials` selects the first inventory lot of `beneficial:<id>` whenever `lotId` is absent (lines 155-161) and rejects any selected lot with `quantity < 1` (lines 165-167). `#consumeBeneficialLot` (lines 219-229) rewrites only `quantity`, leaving `valueCents` untouched. `src/farmbench/engine/scoring.ts#computeNav` sums `lot.valueCents` over every lot (lines 771-773), and `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` rejects only negative beneficial quantity (lines 2319-2325).
- **Impact:** after one lot-backed release, every later release without an explicit `lotId` fails `INSUFFICIENT_INVENTORY` (hidden-state blocker, generic reason), and the phantom 1,800¢ per consumed lot inflates inventory NAV.
- **Fix:** in `src/farmbench/engine/beneficials.ts#releaseBeneficials`, only consider lots when `options.lotId` is supplied (or pick the first lot with `quantity >= 1`); in `#consumeBeneficialLot`, write the remaining value down proportionally (`valueCents * (quantity - 1) / quantity`) and drop the lot at zero, mirroring the zero-lot pruning in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`. Return `{ lotId, quantityAfter, valueAfter }` in the result data, and add a `reason`/`enablingTool` to the `INSUFFICIENT_INVENTORY` data.
- **Positive regression:** buy 1 `beneficial:lady_beetle` lot, release, then release again with no `lotId`; the second release succeeds and no zero-quantity lot remains.
- **Negative regression:** with no beneficial lot at all, a cash-only release still succeeds; `computeNav` before/after consuming a lot differs only by the cash charge, not by a retained lot value.

---

## BEN-M1 - Provisional efficacy band is presented as calibrated; `provenanceId` is unresolvable (Medium)

- **Evidence (source-verified):** `src/farmbench/catalog/provisional.ts` registers `beneficial-lady-beetle-release-band` ("efficacy 0.35; 1800 cents/acre; 30 days", tolerance 25, "Extension-service band only; no field-release efficacy trial is registered"), and `src/farmbench/catalog/source-register.ts` gives it `confidence: 'low'` with `url: null`, `retrievedAtIso: null`. `src/farmbench/engine/observe.ts#buildObservation` publishes the catalogue (lines 363-374) and `src/farmbench/tools/registry/field-work.ts` returns only an opaque `provenanceId` (line 1783). `src/farmbench/catalog/evidence-status.ts#evidenceStatusReport` publishes aggregate counts and never lists provisional ids.
- **Fix:** add `provisional: true`, `confidence: 'low'` and `provenanceId: beneficialProvenanceId(id)` to every `catalogues.beneficials` row in `src/farmbench/engine/observe.ts#buildObservation`, echo the same fields in the `release_beneficials` result (`src/farmbench/tools/registry/field-work.ts`), and add a `provisional` id list to `src/farmbench/catalog/evidence-status.ts#evidenceStatusReport` so the id resolves.
- **Positive regression:** the observation catalogue row for `lady_beetle` carries `provisional: true` and a `provenanceId` that appears in the published evidence report.
- **Negative regression:** a calibrated profile (or the absent-seam case) must not be labelled provisional.

---

## BEN-M2 - Reported suppression disagrees with settlement; no stage/window guard (Medium)

- **Evidence (source-verified):** `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (lines 267-272) computes `suppression` from `beneficialFieldFactor(field, clock, profile.targetPestIds[0])`; the `release_beneficials` result passes `targetPestIds` as the active-pest set (`src/farmbench/tools/registry/field-work.ts` lines 1787-1792). Settlement passes `pestProfileIdsForPressure(...)` (`src/farmbench/engine/agronomy.ts` lines 1719-1740), which excludes `soybean_aphid` outside `vegetative`/`flowering` (`src/farmbench/engine/pests.ts` lines 620-661, 354-367). A release at `grain_fill` is accepted and charged, reports 0.65, and settles at 1. `src/farmbench/engine/observe.ts` line 1290 labels the value the "settlement suppression factor".
- **Fix:** extract one resolver, e.g. `beneficialSuppressionForField(field, cropId, clock, stage)` in `src/farmbench/engine/beneficials.ts`, and use it in `agronomy.ts#fieldPestSuppression`, `activeBeneficialReleaseView`, the release result and `scout_field`. Add `targetActive`, `nextActiveWindow` and `daysRemaining` to the release result, refuse or warn with an `enablingTool` when the target is not active, and correct the `FieldObservation.beneficialReleases` doc comment in `src/farmbench/engine/observe.ts`.
- **Positive regression:** a release made while the aphid is an active susceptible pest reports the same suppression as settlement (0.65).
- **Negative regression:** a release at `grain_fill` either refuses with a window reason or reports suppression 1 with `targetActive: false` - never 0.65.

---

## BEN-M3 - Overlapping same-beneficial releases are charged in full with no added suppression (Medium)

- **Evidence (source-verified):** only same-day duplicates are rejected (`src/farmbench/engine/beneficials.ts#beneficialReleasedToday`, lines 86-98; tool check `field-work.ts` lines 1745-1759). Suppression takes the strongest active release, never a product (`#beneficialSuppression` lines 355-379). The cap counts active records (lines 148-154). A second lady beetle release while the first is active costs another `acres x 1,800` and only extends the window by the overlap; no result field reports marginal days.
- **Fix:** in `src/farmbench/tools/registry/field-work.ts` `release_beneficials`, when an active release of the same beneficial exists, either refuse with `PRECONDITION_FAILED` + `OVERLAPPING_RELEASE` + `daysRemaining` + `enablingTool`, or return `marginalDays` and price only the extension in `src/farmbench/engine/beneficials.ts#releaseBeneficials`.
- **Positive regression:** a release on day 10 and another on day 45 (after expiry) both apply, with a 30-day extension each.
- **Negative regression:** a release on day 10 and another on day 20 either refuses or is priced for 19 marginal days, not a full band.

---

## BEN-M4 - No paired fixed-seed evidence; source-derived quality channel does not repay the fee (Medium, calibration/evidence - not a code defect)

- **Evidence (source-derived; not executed):** with soybean ceiling 70 bu/ac and 1,150¢/bu, weight 0.22, max normal gap 0.3 and 30 of ~130 days, the exact `seasonQualityIndex` multiplier is `exp(0.22*(30/130)*ln(0.805/0.7)) = 1.0071` (+0.71% yield, ~572¢/acre at the ceiling) against 1,800¢/acre. Only the `growthSufficiency` min-gate (`src/farmbench/engine/phenology.ts` lines 1013-1024) can plausibly repay it, and that is unprobed.
- **Fix:** add a paired counterfactual test in `tests/unit/engine/` that builds one soybean stand, clones the state, toggles `field.beneficials`, advances the same seeded days, and asserts `dailyQuality`/`cumulativeQuality` deltas on the release arm only; then either recalibrate `BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre`/`efficacy` against the measured delta or publish the mechanism as marginal and pressure-dependent.
- **Positive regression:** the release arm's `cumulativeQuality` exceeds the control arm's by a measured amount whose harvested value exceeds the fee on the chosen seed.
- **Negative regression:** a non-target release (e.g. lady beetle on corn) changes nothing.

---

## BEN-L1 - Per-acre cash band charged against a per-each lot price (Low)

- **Evidence (source-verified):** `releaseBeneficials` charges `round(acres * 1,800)` (lines 168-171) and separately consumes one `beneficial:lady_beetle` lot priced 1,800¢ per `each` (`src/farmbench/catalog/data/products/bee_supply.json` lines 66-79). The lot is an extra cost, not an alternative.
- **Fix:** pick one basis - either price lots per acre (`unit: 'acre'`, quantity acres) or credit the consumed lot's value against `costCents` in `src/farmbench/engine/beneficials.ts#releaseBeneficials`, and publish the basis in the result (which already reports `priceBasis: 'per_acre'`).
- **Positive regression:** cash charge + lot value consumed equals the published per-acre band for the release.
- **Negative regression:** a release with no lot still charges exactly the per-acre band.

---

## BEN-L3 - Year-boundary clamp truncates the 30-day window (Low)

- **Evidence (source-verified):** `untilDay: Math.min(365, clock.day + 30 - 1)` (line 183) plus the `releasedYearIndex === clock.yearIndex` gate (`#isActiveBeneficialRelease` lines 74-84). A day-350 release is active 16 days; a December release is winter-killed with days left.
- **Fix:** persist an absolute `untilOrdinal` using `src/farmbench/core/calendar.ts#absoluteRunDay`, or add `untilYearIndex`; make winter-kill an explicit documented rule and report `effectivePersistenceDays` in the release result.
- **Positive regression:** a day-350 release is active for 30 days across the year boundary (or reports a 16-day effective window up front).
- **Negative regression:** a release from a prior crop year still does not count against the new season's cap.

---

## BEN-L4 - Release view reports only the first target's suppression (Low)

- **Evidence (source-verified):** `activeBeneficialReleaseView` passes `profile.targetPestIds[0]` only (line 271). `lacewing` has two targets (`BENEFICIAL_PROFILES` lines 30-37).
- **Fix:** in `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`, report `targets: [{pestId, suppression}]` for every target (or a single field-level aggregate) using the shared resolver from BEN-M2.
- **Positive regression:** a lacewing release with both targets active reports suppression for both.
- **Negative regression:** a target with no active pressure reports 1 for that target, not a borrowed value.

---

## BEN-L5 - Stale `lat.md` settlement attribution (Low)

- **Evidence (source-verified):** `lat.md/precision-agronomy.md` line 67 says `beneficialFieldFactor` "scales pest damage in `fieldPestQuality`", and line 69 calls `activeBeneficialReleaseView`'s number the "settlement suppression". Current code settles through `fieldPestSuppression` -> `cropRelevantBeneficialSuppression`; `beneficialFieldFactor` has only the scouting/view callers.
- **Fix:** rewrite those sentences in `lat.md/precision-agronomy.md` to name `fieldPestSuppression`/`cropRelevantBeneficialSuppression` as the settlement path and `beneficialFieldFactor`/`activeBeneficialReleaseView` as the advisory view (this audit does not edit `lat.md/`).
- **Positive regression:** a doc link check finds the settlement sentence naming the settlement symbols.
- **Negative regression:** no doc claims a scouting helper settles.

---

## BEN-L6 - Release record persists no target or efficacy snapshot (Low)

- **Evidence (source-verified):** `src/farmbench/engine/state/field-state.ts#BeneficialRelease` is `{id, beneficialId, releasedYearIndex, releasedDay, untilDay}`. Targets, efficacy and persistence are re-derived from the mutable `BENEFICIAL_PROFILES` row at every read.
- **Fix:** add `targetPestIds` and `efficacy` (or a profile version id) to `BeneficialRelease` in `src/farmbench/engine/state/field-state.ts`, write them in `releaseBeneficials`, expose them in the view, and bound them in `assertCropAnimalCareState`.
- **Positive regression:** a release made before a profile edit still reports its original targets/efficacy.
- **Negative regression:** an unknown persisted `beneficialId` still fails the invariant.

---

## BEN-L7 - Inactive release history is discarded (Low)

- **Evidence (source-verified):** `beneficials: [...active, release]` (line 200) drops every inactive record on the field at the next release; an insecticide completion deletes active records (`src/farmbench/engine/crop-operations.ts` lines 1111-1128). There is no bounded archive.
- **Fix:** keep a bounded `beneficialHistory` (e.g. last 24 records) on the field or in `extendedSystems` when pruning in `src/farmbench/engine/beneficials.ts#releaseBeneficials`, and archive spray-killed records with a reason instead of deleting them.
- **Positive regression:** after two seasons the field still reports the prior season's releases in a bounded history.
- **Negative regression:** the active cap ignores archived records, so a seventh active release is still rejected.
