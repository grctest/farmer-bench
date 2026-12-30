# Stage 2 — Eligibility

Status: **Pass on practice/crop matching (source-verified); partial on crop
authority (EWQ-05)**. `ecosystemPracticeEligible` admits only the documented
practice on eligible crops and rejects a cover-crop or habitat label aimed at
this program. The eligible-crop check trusts the caller's `cropId` string.

## Evidence matrix

| Check | Source symbol / path | Evidence class |
|---|---|---|
| Exact practice + crop gate | `ecosystemPracticeEligible` (`engine/ecosystem-markets.ts`) returns `program.practice === practice && program.eligible_crop_ids.includes(cropId)` | source-verified |
| `nutrient_management` on four crops is admitted | `ecosystemPracticeEligible` with the `eco-water-quality` row | source-verified |
| `cover_crop` / `habitat_strip` rejected for this program | same predicate (`program.practice === practice` fails) | source-verified |
| Rejection is enforced on the enrollment boundary | `ecosystemEnrollmentRecord` throws `RangeError('practice … is not eligible …')`; both enrollment handlers catch it and return `VALIDATION_ERROR` | source-verified |
| Required practice evidence set | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS.nutrient_management = ['fertilize']` (`catalog/ecosystem-markets.ts`), read by `requiredActionsForPractice` | source-verified |
| Field existence and acreage bound | `ecosystemFieldPracticeEligible` (`no_field`/`unknown_field`/`acres_exceed_field`) | source-verified |
| Eligible-crop value is caller-labelled | `enroll_ecosystem_market` passes `cropId: stringArg(input, 'cropId')`; `enroll_ecosystem_market_season` passes `cropId` from args; neither reads `field.cropStand?.cropId` | source-verified — **EWQ-05** |
| Stacking guard is separate from `programStackingAllowed` | `ecosystemEnrollmentGuards` / `ecosystemStackingConflict`; `programStackingAllowed` (`engine/programs.ts`) only gates FSA/CRP/disaster applications | source-verified |

## Complete trace

1. **Exposure.** The eligibility predicate is reachable only through
   `enroll_ecosystem_market` (annual) and `enroll_ecosystem_market_season`
   (in-season); there is no standalone eligibility probe tool, but
   `get_ecosystem_markets` does not publish eligible crops either — the
   catalog list is published in `Observation.ecosystemPrograms`
   (`ecosystemProgramCatalogue`).
2. **Enrollment handler.** `enroll_ecosystem_market` reads `programId`,
   `fieldId`, `practice`, `acres`, `cropId`, rejects a missing field, then runs
   `ecosystemFieldPracticeEligible` (field/acres) and
   `crpConservationConflict`, then `ecosystemEnrollmentGuards`.
   `ecosystemEnrollmentRecord` performs the `ecosystemPracticeEligible` gate.
3. **Season handler.** `enroll_ecosystem_market_season` runs
   `ecosystemFieldPracticeEligible`, then the same enroll guard; the crop and
   practice gate happens inside `ecosystemEnrollmentRecordForSeason` →
   `ecosystemEnrollmentRecord`.
4. **Engine mutation.** Only on a passing gate does
   `ecosystemEnrollmentRecord` build the persisted record and the handler debit
   `professional_fees` / credit `cash` for the registry fee.
5. **Observation.** `Observation.ecosystemPrograms[].eligibleCropIds` exposes
   the eligible crop set and `enablingTool: enroll_ecosystem_market`.
6. **Failure safety.** An inadmissible practice/crop yields `VALIDATION_ERROR`
   from the tool and leaves state unchanged (the record is built inside a
   `try`/`catch` before any ledger write).

## Findings for this stage

- **EWQ-05 (High)** — the eligible-crop gate is satisfied by a caller-supplied
  `cropId` label and is never checked against the field's actual
  `cropStand?.cropId`. A field growing an ineligible crop can be enrolled in
  `eco-water-quality` by naming an eligible crop. Exact fix and regression
  scenarios are in [findings-and-fixes.md](findings-and-fixes.md).
