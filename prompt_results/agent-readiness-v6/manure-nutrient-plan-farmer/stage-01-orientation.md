# Stage 1: Orientation

Whether the agent can read MMP applicability, storage fill, application history and field nutrient state and is told the next enabling action.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `get_mmp_status` (`tools/registry/compliance.ts:720`), `get_manure_applications` (`tools/registry/observe.ts:1143`), `manage_manure action=status` (`tools/registry/manure-storage.ts:124`), `get_field_status` (`tools/registry/observe.ts#observeToolEntries`). |
| Reachable | Verified | All read-only, phase `*`; `get_mmp_status`/`file_report` need the animal catalog supplied by the runner context. |
| Executed | Verified (symbol) | `manureManagementStatus` (`engine/manure-management.ts:214`) and `manureAlerts` (`engine/manure-storage.ts:1127`). |
| Effective | Verified | `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)` (`manure-management.ts:257`); `mmpRequired = effective > 500` (`:258`). |
| Observable | Verified | Status returns fill fraction, freeboard, days-to-full, windrows, haul caps, cadence and alert ids (`manure-storage.ts:126-171`). |
| Settled | N/A | Read-only. |
| Repeatable | Verified | Pure reads. |

## Trace

- Public tool/action: `get_mmp_status`, `get_manure_applications`, `manage_manure action=status`, `get_field_status`.
- Registration/availability: compliance and field_work domains, phase `*`.
- Handler: `manureManagementStatus`, `manureAlerts`, `mmpCadenceView`.
- Engine mutation: none.
- Scheduler/Night caller: none (Night consumers read the same state).
- Persisted state/invariants: `ManureManagementPlanState`, `extendedSystems.manureStorage`, `compliance.manureApplicationRecords`.
- Observation/alert: `manure:full:*`, `manure:unsafe_freeboard:*`, `manure:reconciliation`, `manure:mmp_overdue`, `manure:cured:*`, `manure:turn_due:*`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/manure-management.ts#manureManagementStatus`.
- Evidence class: source-verified.

## Verdict

Fully functional. Applicability correctly uses the greater of design capacity and live herd AU, and reads agree on fill, fee and nutrients.
