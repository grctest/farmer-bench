# Stage 7 - Daily chores: best and worst

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Chores exposed | milking, TMR feeding, water, tank, health, breeding | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` has `feed`, `water`, `bedding`, `clean`, `pen_cleaning`, `vaccinate`, `deworm`, `foot_trim`, `shear`, `inspect`, `vet`, `dispose`, `milking` (1 h, `wageAccount: wages`, `dutyId: milk`), `tank_check` (0.25 h), `breeding` (0.75 h), `pond` | source-verified | met |
| Each chore binds qualified capacity and charges wages once | yes | Care tasks consume worker hours through `workforce.ts` (`workerAvailable(worker, CARE_TASK_SPECS[task].hours)`, standing duties) and the phase chore cap (`herd-work.ts#HERD_CHORE_PHASE_CAP`, overtime `#herdChoreOvertimeCostCents`). The collect path prices its own milking wage against `milkingWagePaidOrdinal` (`registry-livestock.ts` line 1323). The two wage authorities (care `milking` chore and collect) share no once marker. | source-verified | partial (possible same-day double wage) |
| 2x vs 3x milking changes labour | yes | `milkingsPerDay` feeds `parlorMilkingHours(head, milkings)` in `scheduler/capacity.ts#overheadReserveHoursForState`; collect wage hours use the same helper; 3x yields 1.15x (`dairy-operations.ts#dailyMilkKg`) | source-verified | met |
| 2x vs 3x changes mastitis hazard | yes | `advanceHerdForTick` 0.004 (2x) vs 0.008 (3x) | source-verified | met |
| Skips are punished | yes | `missedMilkingFactor` -15%/session; missed sessions drive mastitis and SCC; tank warms when uncollected; `milkSpoilageShare` and dump share reduce sale value | source-verified | met |
| Blocked/skipped chore recoverable, not paid and forgotten | yes | `milkingQueued` flag awaits a qualified hand; care ledger `careStatus` publishes overdue and the enabling chore; `rest_until_fit` restores exhausted hands; phase cap spills into priced overtime rather than silent loss | source-verified | met |
| Chore mutates persisted herd/tank state | yes | care ledger (`lastFed*`, `lastWaterCheck*`, `lastBedding*`, `recentTasks`), health delta, herd SCC/tank from Night tick | source-verified | met |

## Trace

- Tools: `manage_livestock` (`feed`, `water`, `collect`, `treat`, `breed`, chores), `manage_dairy` (`tank_check`-equivalent status/cool), `assign_task`/`manage_workforce` for care duties, `get_herd_status`.
- Handler: `registry-livestock.ts#manageLivestock` (collect handler), `registry-livestock-husbandry.ts` (`dry_off`, `set_milking`), `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`.
- Engine: `care.ts#recordCareTask`, `#careStatus`; `herd-work.ts#recordDirectHerdChore`; `machinery.ts#parlorMilkingHours`; `livestock-tick.ts` Night missed/mastitis pass.
- Night: `advanceHerdForTick`; labour Night pass.
- Persisted: `HerdState.care`, `milkingsToday`, `lastMilkingOrdinal`, `milkingWagePaidOrdinal`, `tankTempC`.
- Observation: `get_herd_status` care ages/neglect flag; milkings due; `MILK_QUEUED` style alert.
- Ledger/NAV: wages debit `wages`/cash; parlor wear; overtime postings.
- Invariants: `milkingWagePaidOrdinal` must be a positive 1-based day ordinal; `milkingsPerDay` is exactly 2 or 3; `milkingsToday` non-negative integer.

## Notes / limits

- Milk accrues per tick from the lactation curve whether or not a milking chore was booked; the milking bookkeeping (`milkingsToday`) is written by `collect`, and the missed-session counter is what punishes skipping. The chore and the collect are therefore parallel, not one gate.
- The 3x option is reachable through `manage_livestock action=set_milking` (`timesPerDay` 2/3).
