# Stage 2 — Eligibility

`ecosystemPracticeEligible` must accept only the documented `habitat_strip`
practice on an eligible crop and reject nutrient-management or cover-crop
labels aimed at `eco-biodiversity`. The live field/practice gate must let a
correct agent arrive, and it must bind the crop claim to state.

## Evidence matrix

| Gate | Source symbol / caller | Behaviour | Evidence class |
|---|---|---|---|
| Program practice + crop | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (line 143), called by `ecosystemEnrollmentRecord` (line 199) | accepts only `program.practice === practice` and `program.eligible_crop_ids.includes(cropId)` | source-verified |
| Rejection of other labels | same | for `eco-biodiversity`, `nutrient_management` / `cover_crop` throw `RangeError` in `ecosystemEnrollmentRecord`; season and annual handlers catch it and return `VALIDATION_ERROR` | source-verified |
| Field/practice state gate | `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (line 325) | requires known field, `acres <= field.acres`, and completed work orders on the field matching `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS[habitat_strip] = ['plant']`, then feeds `evaluatePracticeEvidence` | source-verified |
| Required action map | `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` | `habitat_strip: ['plant']` | source-verified |
| Agent-filed evidence filter | `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (line 599) | filters `entry.filedByAgent && entry.advisory !== true && targetId === fieldId && requiredActions.includes(action)` | source-verified |
| Auto-log writer | `src/farmbench/engine/operations-log.ts#autoLogEntryForWorkOrder` / `#recordCompletedWorkOrder` (line 157) | completed recordable work (`plant` is recordable) is logged with `filedByAgent: false`; the log entry carries the `workOrderId` | source-verified |
| Agent log writer | `src/farmbench/engine/operations-log.ts#fileOperationsLog` (line 206) | `plant` (recordable) refuses a call without a `workOrderId` (`NO_WORK_EVIDENCE`) and refuses a work order that already has a log entry (`ALREADY_FILED`) | source-verified |
| Crop binding to field | `EcosystemMarketRecordState` (`state/advanced-systems-state.ts:298`) | record has no `cropId` field; `ecosystemPracticeEligible` checks only the caller string, never the field's stand (EB-15) | source-verified |
| Over-field acreage | `ecosystemFieldPracticeEligible` (line 325) returns `acres_exceed_field`; but the annual handler (`advanced-systems.ts:2150-2165`) filters that reason out and still enrolls (EB-09) | source-verified |
| Season vs annual ordering | season handler (`programs.ts:1564-1576`) requires the full eligibility `ok`; annual only rejects `no_field`/`unknown_field` (EB-09) | source-verified |
| CRP exclusion | `src/farmbench/engine/programs.ts#crpConservationConflict` called in both enrollment handlers and in `verifyEcosystemCreditsForYear` (line 665), `verifyEcosystemCreditsFromState` (line 830) and settle/expiry | refuses a field-year with a CRP enrollment/payment | source-verified |
| Program stacking scope | `src/farmbench/engine/programs.ts#programStackingAllowed` | only arc/plc/crp/eqip conflicts; not used for ecosystem records (by design per the prompt) | source-verified |

## End-to-end trace

- **Public tool / action**: `enroll_ecosystem_market` and `enroll_ecosystem_market_season`; `verify_ecosystem_credits`.
- **Registration / availability**: the three tools are provider-visible; no `available`/`prerequisite`; phases `*` (annual/verify) and `M/A/E` (season).
- **Handler**: annual → `advanced-systems.ts:2150`; season → `programs.ts:1564`; verify → `advanced-systems.ts:2359`.
- **Engine mutation**: season returns `FIELD_PRACTICE_INELIGIBLE` when any eligibility reason is present; annual enrolls and returns `pendingEvidence` for the reasons it defers; verify calls `ecosystemEvidenceValid` and then `ecosystemFieldPracticeEligible`, rejecting with the returned reasons.
- **Scheduler / Night caller**: none for eligibility.
- **Persisted state / invariants**: no `cropId` persisted; record stores `practice` and `acres`. `assertEcosystemRecord` checks practice non-empty and acres positive but cannot check crop eligibility.
- **Observation / alert**: `ecosystemProgramCatalogue` publishes `practice` and `eligibleCropIds`; the per-record terms publish `practice` and `acres`; no required-action list is published (EB-08).
- **Ledger / NAV settlement**: eligibility gates occur before any ledger posting; a rejected season enroll posts no fee.
- **Exact source symbols**: `ecosystemPracticeEligible`, `ecosystemFieldPracticeEligible`, `requiredActionsForPractice`, `evaluatePracticeEvidence`, `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`, `crpConservationConflict`, `programStackingAllowed`.

## Stage verdict

**Partially functional.** The eligibility function itself is correct and is
called on every path: `eco-biodiversity` accepts only `habitat_strip` on the four
eligible crops and rejects `nutrient_management` / `cover_crop` labels. But the
live state gate is unreachable through the public surface (EB-13), the crop
label is never bound to the field stand (EB-15), and the annual handler defers
`acres_exceed_field` rather than refusing it (EB-09).

