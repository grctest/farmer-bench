# Stages 4-6: cadence and capacity, task authority, payroll

Covers section-3 stages 4-6 for the `milker` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | `manage_livestock action=set_milking` (`timesPerDay 2|3`) | livestock entry | `setMilkingLivestock` | `herd.milkingsPerDay` | parlor reserve reads it | `herd.milkingsPerDay` | 3x note (yield up, mastitis up) | none | `registry-livestock-husbandry.ts:921-966` | source-verified |
| 4 | parlor hours | capacity reserve | `parlorMilkingHours`, `parlorHoursForState` | reserve | `capacityResourcesForState` | n/a | `milkingHoursReserved` | n/a | `machinery.ts:390-405`, `scheduler/capacity.ts:396-418` | source-verified |
| 4 | missed milkings | passive | Night dairy tick | `missedMilkings`, mastitis/SCC pressure | Night | `herd.missedMilkings`, `milkingsToday` | `milkingsMissed` in observation | yield loss | `livestock-tick.ts:1007-1044`, `observe-views.ts:3650-3674` | source-verified |
| 5 | `manage_livestock collect` binding | livestock entry | `collectLivestock` | binds milker, pays wage, wears parlor | parlor session capacity | parlor session, worker hours | `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `PARLOR_BUSY`, `PARLOR_OVER_CAPACITY` | wage cost | `registry-livestock.ts:1323-1466`, `:1772-1798` | source-verified |
| 6 | `pay_payroll` | labor-payroll entry | payroll handler | clears accrual, premium | Night ages bill | `wagesPayableCents` | `PAYROLL_NOW` | `labor`/`insurance`/cash | `labor-payroll.ts:19-221` | source-verified |

## Trace notes

- **Cadence is real and sized from state.** `PARLOR_HOURS_PER_40_COWS = 2.5` and
  `parlorMilkingHours(head, milkingsPerDay)` scale with cows and cadence (`machinery.ts:390-405`);
  `parlorHoursForState` reserves them from persisted head/cadence and a serviceable parlor or robot
  (`capacity.ts:396-418`). `set_milking` accepts only 2 or 3 (`registry-livestock-husbandry.ts:937-948`).
- **Missed milkings are consequential and visible.** The Night dairy tick compares
  `milkingsToday` against the cadence, raises mastitis/SCC pressure and cuts yield through
  `missedMilkingFactor` (`livestock-tick.ts:1007-1044`, `dairy-operations.ts:166-172`); the
  observation reports `milkingsDue/Done/Missed` (`observe-views.ts:3650-3674`).
- **Binding is enforced at collect.** The parlor path builds the milker candidate set from
  specialty + 0.5, then availability, daily cap and `operatorQualifiedForOperation`
  (`registry-livestock.ts:1323-1361`). Missing specialty returns `SPECIALTY_REQUIRED` with an
  enabling tool and only stamps `milkingQueued` (no hours, no yield) (`:1158-1169`, `:1396-1415`).
  Parlor stalls and same-day sessions are capped (`:1292-1322`).
- **Pay.** The bound milker accrues `milkingHours * hourlyWageCents` through `updateWorkerDay`
  (`:1772-1798`) and settles at Night like any hired hand; the premium applies in payroll
  (`labor-payroll.ts:98-102`). No milker-specific band is invented.

## Stage verdicts

- Stage 4: **Fully functional** (source-verified cadence, proportional hours, missed-milking
  consequences).
- Stage 5: **Partially functional** (collect enforces the specialty; `assign_task kind=milking`
  neither enforces it nor milks - MK-01/MK-02; default operator selection refuses owner milking -
  MK-03).
- Stage 6: **Fully functional** (source-verified band pay, premium, comp; no milker band).
