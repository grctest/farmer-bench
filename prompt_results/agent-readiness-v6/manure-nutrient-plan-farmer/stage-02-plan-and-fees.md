# Stage 2: Plan and fees

Whether an MMP can be filed, its fee collected, and the mandatory MMP path is distinct from the voluntary synthetic N plan.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `file_report` phase `M/A/E` (`tools/registry/compliance.ts:465`); aliases `mmp`, `manure_management_plan`, `mmp_initial`, `mmp_annual_update` (`:485-493`). |
| Reachable | Verified | Requires `mmpRequired` and the animal catalog; annual update requires a prior initial filing and a due year (`:77-128`). |
| Executed | Verified (symbol) | `fileManureManagementPlan` (`:63`) posts the fee and persists the filing (`:192-244`). |
| Effective | Partial | Applicability uses effective AU, but the persisted filing capacity is design-only (MNP-01). |
| Observable | Verified | `get_mmp_status` reports classification, quotes, arrears, cadence and `statusTool`. |
| Settled | Verified | Fee posted to `professional_fees`/`cash` (`:192-199`); plan persisted under `extendedSystems.compliance`. |
| Repeatable | Partial | Repeat initial returns `ALREADY_FILED`; annual update requires a due year. |

## Trace

- Public tool/action: `file_report report_type=mmp|mmp_initial|mmp_annual_update`; `get_mmp_status`; `get_nmp_status` (synthetic, voluntary).
- Registration/availability: compliance domain, `M/A/E`.
- Handler: `fileManureManagementPlan`, `fileNutrientManagementPlan`.
- Engine mutation: writes `ManureManagementPlanState` with `filings`, `initialFiledAt`, `anniversaryDayOfCropYear`, `anniversaryMonth`, `initialFeePaid`, `lastAnnualFeePaidYearIndex`.
- Scheduler/Night caller: `sweepMmpDeadlines` in `settlementSweepsNight` (`engine/finance/lending-night.ts:139`).
- Persisted state/invariants: `ManureManagementPlanState`; `engine/state/manure-invariants.ts` checks filing-history consistency.
- Observation/alert: `get_mmp_status`; `manure:mmp_overdue`.
- Ledger/NAV: `professional_fees` debit, `cash` credit; no NAV asset.
- Source symbol: `src/farmbench/tools/registry/compliance.ts#fileManureManagementPlan`.
- Evidence class: source-verified.

## Verdict

Partially functional. Filing and fee collection work; the capacity recorded on the filing disagrees with the effective capacity used for applicability and the initial permit fee (MNP-01).
