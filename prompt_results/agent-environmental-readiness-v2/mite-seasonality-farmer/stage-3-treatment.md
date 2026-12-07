# Stage 3 - Treatment

**Agent goal:** `manage_bees treat` reduces mites and imposes a withdrawal period.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=treat` (`inventoryLotId`, optional `force`) |
| Registration / availability | `src/farmbench/tools/livestock/registry-livestock-bees.ts:211` |
| Handler | `manageBeesTreat` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:555`) |
| Engine mutation | immediate knockdown; engine cumulative clearance at `mite_treatment_days`; health/honey effects |
| Scheduler / Night caller | apiary TickSystem (`src/farmbench/engine/bees.ts:1312`) |
| Persisted state / invariants | `miteTreatment{startedAtTick,startingMiteLevel,accumulatedMiteGrowth,immediateKnockdownApplied}`, `honeyWithdrawalUntilTick` |
| Observation / alert | guard withdrawal days; `apiary:withdrawal` alert |
| Ledger / NAV | `chemical` debit / `inventory` credit |
| Source symbol | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:666`, `src/farmbench/engine/bees.ts:1313` |
| Evidence class | source-verified |

## Trace

The tool refuses a second treatment while one is active or a withdrawal is open, and refuses
treatment when honey is on the hive unless `force` (`:580`, `:589`). It consumes one
`mite-treatment` dose, applies `mite_immediate_efficacy` (0.83) at once, and sets
`honeyWithdrawalUntilTick = ticks + (mite_treatment_days + post_withdrawal_days) * 4` = 224 ticks
(56 days) (`:669`). On the Night tick the engine tracks `accumulatedMiteGrowth` and, when the
treatment window ends, applies `mite_cumulative_efficacy` (0.92) from the starting level plus
regrowth, then clears the treatment (`src/farmbench/engine/bees.ts:1329`).

The withdrawal continues after the treatment clears, which is correct: harvest of hive honey is
blocked during withdrawal (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:101`).

## Stage gates

- Exposed: yes.
- Reachable: yes with a dose in inventory.
- Executed: yes.
- Effective: yes - mite level drops, withdrawal persists.
- Observable/recoverable: guard and alert.
- Settled/durable: persisted with invariants.
- Repeatable/economical: real dose cost and 56-day lockout.

**Verdict: fully functional.**
