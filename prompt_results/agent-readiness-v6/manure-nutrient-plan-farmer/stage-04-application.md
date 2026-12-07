# Stage 4: Application

Whether `apply_manure` converts herd manure into field nutrients, records compliance evidence, and applies winter/setback/incorporation rules with recoverable outcomes.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `apply_manure` phase `*` (`tools/registry/manure.ts:755-761`); optional winter/setback/incorporation args documented in the description. |
| Reachable | Verified | Requires a known herd with `manureKg`, a known field, positive `manure_kg` ≤ herd pool, `acres` ≤ field acres, a supported method (`manure.ts:218-290`). |
| Executed | Verified (symbol) | `applyManure` applies nutrients and appends a `DrawnApplicationRecord` (`:646-728`). |
| Effective | Partial | Gross nutrients are recorded; efficacy-scaled nutrients settle into soil exactly once (`:641-703`). Winter AU and setback inputs are not fully consistent with `apply_manure`'s own status authority (MNP-02/MNP-03 are the compost twin). |
| Observable | Verified | Returns `warnings`, `efficacyFactor`, `ignoredArgs`, `winterRuleAssessment`, `remainingManureKg`. |
| Settled | Verified | Record retained under `compliance.manureApplicationRecords`; herd pool and storage both debited synchronously (`storageDrawn: true`). |
| Repeatable | Verified | Record ids sequential (`MANURE-00001`); unit validation throws before commit on bad input. |

## Trace

- Public tool/action: `apply_manure` with `field_id`, `herd_id`, `manure_kg`, `application_method`, optional `hours_to_incorporation`, `water_class`, `snow_cover_cm`, `ground_frozen`, `emergency_dnr_variance`.
- Registration/availability: field_work domain, phase `*`; mutations still blocked during non-interactive Night by the dispatcher.
- Handler: `applyManure`.
- Engine mutation: `applyNutrients`, `withOrganicMatter`, `removeManureFromPool`, `drawManureFromStorage`, `recordViolation`.
- Scheduler/Night caller: storage Night drawdown skips `storageDrawn` records (`engine/manure-storage.ts:549-551`).
- Persisted state/invariants: `ManureApplicationRecord`; `engine/state/manure-invariants.ts`.
- Observation/alert: `get_manure_applications`; inspection lottery consumes recorded violations.
- Ledger/NAV: no spread cost is posted (`laborMachineryAndSpreadingCost: 'not_modeled'`); soil nutrients affect NAV through crop value.
- Source symbol: `src/farmbench/tools/registry/manure.ts#applyManure`.
- Evidence class: source-verified.

## Verdict

Partially functional. Free-will-with-fines, variance-from-state, and single mass debit are implemented; caller capacity and some optional args are echoed as ignored rather than trusted. Economic effect of nutrients is not re-probed.
