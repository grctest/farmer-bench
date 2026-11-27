# Stage 7 — Daily chores (milking/TMR/tank)

**Verdict: Mostly functional.** Milking and TMR chores bind labour; 2x vs 3x changes cost and mastitis hazard. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS.milking` hours/wage account | `src/farmbench/engine/care.ts:123-135` | source-verified |
| 2x vs 3x milking changes mastitis rate | `src/farmbench/engine/livestock-tick.ts:845`; `livestock-cohorts.ts:1077` | source-verified |
| `missedMilkings`/`lastMilkDay` consumed at tick | `livestock-tick.ts:809-832` | source-verified |
| Worker binding by hours | `src/farmbench/engine/workforce.ts:254` | source-verified |

## Full trace

- **Public tool / exact schema.** `husbandry_task action=milking/tank_check`, `manage_dairy` tools; crew hours from spec.
- **Handler / engine mutation.** Each task posts `labor`/`cash` once and stamps herd; `lastMilkingOrdinal`/`milkingsToday` feed missed-session calculation.
- **Night caller.** Missed milkings reduce yield via `missedMilkingFactor` (`dairy-operations.ts`).
- **State + invariants.** Task ledger bounded; no paid-and-forgotten chore on precondition failure.
- **Observation / alert.** Overdue milking/tank alerts name next tools.
- **Ledger / NAV.** Wages charged once; yield change flows to milk cash.
- **Exact source symbols.** `CARE_TASK_SPECS` `care.ts:54`; `missedMilkingFactor` `dairy-operations.ts`; `advanceDairyCows` `livestock-cohorts.ts:1052`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 3x milking doubles mastitis hazard (0.008 vs 0.004) and raises labour (`care.ts` hours + `CARE_TASK_SPECS` wage). Pass.
- No chore mints milk: milk is produced by the gated collect path (`dairy-operations.ts:659-682`). Pass.
