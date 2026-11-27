# Stage 4: Application

## Verdict

**Partially functional.** apply_manure is live and draws from storage; winter/setback rules are efficacy/violation modifiers rather than hard refusals, matching prompt intent.

## Public surface and trace

- **Public tool / action:** apply_manure (*; mutation blocked during non-interactive Night)
- **Exact schema / aliases:** field_id/fieldId, herd_id/herdId, manure_kg/manureKg, application_method; optional incorporation/water class/setback/frozen-ground/AU-capacity/emergency variance.
- **Registration & availability predicate:** manureToolEntries (tools/registry/manure.ts:730); phase * read/mutation distinction enforced by dispatcher Night lock (not probed).
- **Handler:** apply_manure invoke (registry/manure.ts:734+) -> engine/manure-application.ts helpers.
- **Engine mutation:** calculateManureNutrients (manure-application.ts), manureSetbackCheck, manureWinterSpreadAssessment, manureVolatilizationLossFraction; drawManureFromStorage (manure-storage.ts:377).
- **Scheduler / Night caller:** appliedTodayKg consumes records next Night; storageDrawn flag prevents double debit (manure-storage.ts:424-441).
- **Persisted state & invariants:** compliance.manureApplicationRecords; storage facility levelKg; notices for violations.
- **Observation / alert:** get_manure_applications (observe.ts:1087); violations in application record payload.
- **Ledger / NAV settlement:** Nutrient value enters crop soil; labor/machinery/spreading cost explicitly not modeled.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Single apply_manure entry (source-verified). |
| Reachable | Field/herd IDs and inventory required (source-verified). |
| Executed | Handler routes to helpers; no probe (source-verified). |
| Effective | Gross vs efficacy-scaled nutrients must be applied once; helper chain source-verified only. |
| Observable | get_manure_applications exposes records (source-verified). |
| Settled | Storage drawdown once via storageDrawn flag (source-verified). |
| Repeatable | No probe (not probed). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Nutrient profile bands and validation live | source-verified | engine/manure-application.ts MANURE_PROFILE_BANDS, validateManureProfile, validateManureApplicationRecordUnits |
| Setback and winter ban helpers live; MANURE_SETBACK_M and isWithinProvisionalWinterManureBan | source-verified | engine/manure-application.ts |
| Incorporation timing helper present | source-verified | manure-application.ts#manureIncorporationTiming |
| Direct application records are what storage consumes | source-verified | manure-storage.ts:424-441, :456 |

## Notes

Prompt-specified free-will behavior (reduced efficacy + violations, not hard refusal) is consistent with helper-based assessments; no runtime confirmation.
