# Stage 01 — Identity and registration — MMP

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-01, F-15)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: threshold 500, initial fee 25,000¢, 15¢/AU, min 1,500¢, cap 50,000¢ | `engine/manure-management.ts:11-19` |
| source-verified: `MMP_RECORD_RETENTION_YEARS = 5`, framework with disabled synthetic-N enforcement | `manure-management.ts:22`, `:33-49` |
| source-verified/absent: no `manure management plan` in `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` | `manure-storage.ts:40-44`, `manure-application.ts:37-66`, `waste-system.ts:439-491` |
| source-verified: status classification `mmp_required|safo_exempt` | `manure-management.ts#manureManagementStatus:133-178` |
| source-verified/absent: no `manureStorage` read in status | `manure-management.ts:73-114` |
| source-verified: `MAX_MANURE_FACILITIES = 12` (storage records, not plan records) | `manure-storage.ts:53` |
| committed-artifact: MMP framework documented | `lat.md/environmental-systems.md#Manure management:7-11` |

## Full implementation trace

Public tool/action: `get_mmp_status` (compliance, `*`), `file_report report_type:'mmp'|'mmp_annual_update'` (compliance, M/A/E), `get_manure_applications` (observe).

Schema/registration: single entries (`tools/registry/compliance.ts:450+`, `:665-685`; `tools/registry/observe.ts:1072`); no placeholder.

Availability: filing requires animal catalog and ≥500 effective AU; status requires catalog.

Handler → engine mutation: filing computes initial fee + construction permit quote or annual arrears, posts `professional_fees`/`cash`, writes `manureManagementPlan` with `filings`, `initialFiledAt`, `anniversaryDayOfCropYear`, `lastAnnualFeePaidYearIndex`, `recordsRetainedThroughYearIndex`.

Scheduler/Night: `sweepMmpDeadlines` at `finance/lending-night.ts:124`.

Observation/alert: `get_mmp_status` returns all quote/status fields; `get_manure_applications` lists records.

Ledger/NAV/settlement: filing fee is a balanced posting; no compliance asset/liability in `scoring.ts#navCore:722-743`.

Invariants: `state/manure-invariants.ts#assertManureManagementPlanState` validates plan shape and year stamps via `assertStateInvariants`.

Evidence class: source-verified; no runtime probe.

## Conclusion

The MMP entity is implemented as compliance state, correctly complete as a status/fee/pricing loop. It is not a facility: `registerManureFacility` writes a different seam, and the status function never reads that seam, so the prompt's storage→MMP gate does not exist.
