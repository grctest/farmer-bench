# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated `start_work_order` till passes; Night ticks with no service; freezing-season exposure |
| Handler/engine | `machinery-system.ts#createMachinerySystem`; `machinery.ts#breakdownHazard`, `#machineBreakdownProbability`, `#machineColdExposureLossPct`, `#machineryNeglectUpliftPct`; `machinery-system.ts#tillageImplementBreakageHazard`; `soil-grading.ts#compactionUplift`; `crop-operations.ts#compactionAfterPass`. |
| Clamps | wear per pass capped at 5 points; standalone breakdown hazard capped 0.25 and uplifted total 0.6; structural break cap 0.12; cold exposure cap 8 pct/night with repeated-exposure decay `max(0.1, 1/(1+count*0.25))`; compaction uplift cap 0.25; `compactionYieldFactor` floor 0.75; deep compaction clamped 0..1; `machineWorkRateFactor` 0 below condition 40. |
| Integer settlement | condition/percentages rounded to 2 dp; ledger cents are safe integers (`core/money.ts#assertSafeInteger`). |
| Persistence | condition, hours, odometer, exposure counters, compaction, deep compaction, rooting depth, seedbed stamp, last tillage day. |
| Observation | `SERVICE_DUE`, `MACHINE_COLD_EXPOSURE`, `IMPLEMENT_STRUCTURAL_BREAK` notices name the recovery tool. |
| Recovery | `schedule_maintenance` restores condition and resets the hour/km clocks; `repair_machine`; `calibrate_equipment`. |
| Buyer/disposal | sale quote follows the degraded condition. |
| Ledger/NAV | each repair/fuel posts once. |
| Exact source symbol | `machinery.ts#machineColdExposureLossPct`; `machinery-system.ts#tillageImplementBreakageHazard`; `soil-grading.ts#compactionYieldFactor`. |
| Evidence class | source-verified |

**Verdict: PASS.** Degradation grows with hours and exposure under explicit
caps. One observation: a shallow till pass always rewrites `deepCompaction`
(`crop-operations.ts` line ~2005) via `(field.deepCompaction ?? field.compaction ?? 0) + uplift*0.15`,
so wet shallow tillage can *raise* deep compaction even though only deep-rip
lowers it - bounded and intentional-looking, but the agent-facing `deepReach`
relief is not the only writer.
