# Stage 6 - Manure and compliance

Question: do MMP status, field application, storage, composting, waste/dead-stock duties, setbacks, winter bans and Night fees reconcile nutrient units, facility volume, records, alerts and penalties?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| MMP status | `get_mmp_status` | `manureManagementStatus`, `mmpCadenceStatus` | `src/farmbench/tools/registry/compliance.ts:778-800`; `src/farmbench/engine/manure-management.ts:281-336` |
| Application | `apply_manure` | nutrient calc, setbacks, winter rule | `src/farmbench/tools/registry/manure.ts:400-680` |
| Setbacks | engine | `manureSetbackCheck` from field distances | `src/farmbench/engine/manure-application.ts:646-703`; `registry/manure.ts:560-585` |
| Winter rule | engine | `manureWinterSpreadAssessment` | `src/farmbench/engine/manure-storage.ts:1082`; `registry/manure.ts:471-520` |
| Storage Night | finance system | `advanceManureStorageNight` | `src/farmbench/engine/finance-system.ts:198`; `manure-storage.ts` |
| Manure tools | `manage_manure` | register/status/haul/sell/pile/turn/apply | `src/farmbench/tools/registry/manure-storage.ts:85` |
| Storage tools | `manage_manure` storage entries | `manureStorageToolEntries` | `src/farmbench/tools/registry/manure-storage.ts` |
| Application records | invariant | `assertManureApplicationRecords` | `src/farmbench/engine/state/manure-invariants.ts:27`; `state/invariants.ts:577` |
| Annual fee | engine | `manureManagementAnnualFeeCents` | `manure-management.ts:339-353` |
| Synthetic-N threshold | status only | `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` | `manure-management.ts:82-86`, `:457-460` |
| Observations | `get_observation` | `manureReadinessObservation` | `src/farmbench/engine/observe.ts:3264`, `:3383` |

## What works

- Application is state-derived: nutrients come from the herd's species and manure mass, setbacks come from field distances (not caller args), snow/frozen ground come from weather/soil, and winter prohibition follows the calibrated assessment above 500 AU or the provisional Dec 21-Apr 1 ban otherwise.
- Breaches are recorded for the inspection lottery and cut efficacy, matching the documented free-will/priced-violation design; a caller boolean cannot lift the winter cut (it is echoed as ignored).
- Storage advances at Night, and the application-record invariant runs inside `assertStateInvariants`.
- MMP status reports cadence (P-index, soil test, anniversary month), facility warnings, annual fee and a manure readiness observation with enabling tools.

## What is broken or missing

- **Synthetic-NMP threshold enforcement is disabled** (`manure-management.ts:82-86`). The status discloses it, and the code says there is no statutory N threshold, but the benchmark's MMP lens therefore has no teeth on nutrient over-application beyond the runoff/setback path. The prompt's prior audit kept this open (High); this audit treats it as a **disclosed deliberate gap (Medium)** rather than a hidden defect.
- **Setback distances can be absent** from a field; the application then treats unknown as a runoff violation and halves efficacy (`registry/manure.ts:575-590`). That is fail-closed but punishes a field for missing catalog data the agent cannot supply.
- **The annual MMP fee and cadence are report-only** unless a Night consumer posts them; only the storage pass is confirmed in the finance system.
- **Dead-stock duty** (a dead animal must be disposed of) was not traced; only the manure paths were.

## Verdict for this stage

Partially functional: application, storage and records are real and invariant-checked; threshold enforcement is deliberately absent and some status data is report-only.

## Fixes

1. Decide whether NMP nutrient thresholds should be enforced; if yes, derive them from MMP records and post penalties. If no, state it in the benchmark docs.
2. Treat missing field setback distances as `setback_unknown` without a violation, or require them in the opening state.
3. Confirm or wire the annual fee posting and dead-stock duty.

## Regression scenarios

- Positive: a winter application inside the ban is flagged with half efficacy and a recorded violation; a compliant spring application records full nutrients.
- Negative: a caller-supplied `snowCoverCm`, `groundFrozen` or `emergencyDnrVariance` is echoed and ignored; applying without a registered storage facility does not create phantom capacity.
