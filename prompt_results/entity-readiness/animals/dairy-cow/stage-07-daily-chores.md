# Stage 7 - Daily chores (best and worst)

**Status: Partially functional (source-verified).** Milking, feeding, watering, bedding, cleaning, vaccination, deworming and vet care are paid, capacity-bound chores with once-per-phase guards, and 2x/3x milking changes both labour and mastitis hazard. There is no dedicated tank check or SCC observation chore beyond `inspect`.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Milking chore is real and priced | `husbandry_task milk`, `collect` | `care.ts#CARE_TASK_SPECS.milking` (crew hours, wage account); `parlorMilkingHours(head, milkings)` | `care`, worker seams | care status | ledger | source-verified |
| 2x vs 3x changes labour and mastitis | `set_milking`, `collect`, Night | `dailyMilkKg` frequency 1.15; `livestock-tick.ts:1066` 0.008 vs 0.004; `parlorMilkingHours` | `milkingsPerDay` | result | labour + SCC | source-verified |
| Care specs cover feed/water/bedding/clean/vaccinate/deworm/vet | `husbandry_task` | `care.ts#CARE_TASK_SPECS` | `herd.care` | `get_herd_status` | cost/health | source-verified |
| Chore binds capacity and charges once | `husbandry_task` | `recordCareTask`; `herd-work.ts#recordDirectHerdChore` (`HERD_CHORE_PHASE_CAP`, overtime); `labor.ts#recordOperatorHoursWorked` | extended systems | chore count | one posting | source-verified |
| No double claim | `husbandry_task` | `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay` | `herd.care` | no-op | none | source-verified |
| Skipped chore observable/recoverable | observation | `careStatus` -> `get_herd_status`; care alerts; welfare care score | care ledger | neglect reasons | welfare | source-verified |
| Tank/SCC monitoring chore | `inspect`, `manage_markets` | `inspect` care task records diagnostics; SCC read in herd detail; no dedicated tank check care task | `care` | status | n/a | source-verified |

## Trace

The milking routine is the dairy-specific chore: a parlor or robot is required at collection, milking hours scale with head and sessions, and 3x milking raises milk 15 % but doubles the mastitis hazard. Care tasks share the direct-charge allowance; extra chores in a phase pay overtime. `inspect` records diagnostics and feeds SCC/mastitis reads, but the bulk tank has no care task of its own.

## Findings

- **DC-14 (Low):** there is no tank-check care task even though a warm tank is the largest single dairy loss. Fix: add a `tank_check` care task that reads `tankTempC` and offers `manage_dairy action=service_cooler`. Positive: the chore appears in `get_herd_status` with the current tank temperature. Negative: no effect for non-dairy species.
