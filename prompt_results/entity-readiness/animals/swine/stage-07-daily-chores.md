# Stage 7 - Daily chores (best and worst)

**Status: Partially functional (source-verified).** Feed, water, bedding, cleaning, vaccination, deworming, hoof and vet care are real paid chores with capacity bounds and once-per-phase guards. There is no swine-specific ventilation-check chore; ventilation is a paid microclimate setting.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Chore specs with hours/cost/health | `husbandry_task` | `care.ts#CARE_TASK_SPECS` (feed 0.5 h, water 0.25, bedding 0.5, clean 1, vaccinate 1 h/5,000 c, deworm 0.5 h/1,500 c, foot_trim 1 h/3,000 c, vet 2 h/15,000 c, dispose 0.5 h/2,500 c) | `herd.care` | care status | ledger via `recordCareTask` | source-verified |
| Chore binds capacity / charges wages once | `husbandry_task`, chores | `care.ts#recordCareTask`; `herd-work.ts#recordDirectHerdChore` (crew-hour gate, `HERD_CHORE_PHASE_CAP`, overtime priced); `labor.ts#recordOperatorHoursWorked` | extended systems, worker seams | chore count in result | one ledger posting | source-verified |
| Cannot claim twice in a tick/day | `husbandry_task` | `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay` | `herd.care` | no-op second claim | none | source-verified |
| Skipped chore is recoverable/observable | observation | `care.ts#careStatus` -> `get_herd_status`; `observe-alerts.ts` care alerts | care ledger | neglect flag/reasons | welfare/care score | source-verified |
| Swine routine procedures | `manage_livestock action:castrate/tag_id/...` | `routine-husbandry.ts#ROUTINE_PROCEDURES` (castrate and tag_id allow swine) | `herd.procedures` | records | cost/welfare | source-verified |
| No swine-specific ventilation chore | n/a | `microclimateLivestock` (paid setting) is the only airflow lever; `SPECIES_CHORES` has no swine row (`species-husbandry.ts`) | n/a | n/a | n/a | source-verified |

## Trace

Chores are direct-charge actions: each has published hours, cost and health delta;
the first chores in a phase are free capacity and extras pay overtime. The claim
guards make a repeated call a no-op for benefits while still charging the ledger
only where documented. Care ages feed the welfare score and the neglect alert, so a
skipped chore is visible and recoverable rather than silently beneficial.

## Findings

- **SW-L4 (Low):** the swine chore list omits a ventilation check even though the
  prompt treats it as a daily chore. Fix: add a `ventilation_check` care task (or
  alias) that reads/refreshes `ventilationAirflowHours` and charges its hours.
  Positive: the chore appears in `get_herd_status`. Negative: no change for other
  species.
