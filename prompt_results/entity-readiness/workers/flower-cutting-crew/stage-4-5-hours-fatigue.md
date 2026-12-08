# Flower cutting crew stages 4-5: per-cut hours, work-order binding, fatigue

## Stage 4 - Per-cut hours and work-order binding

| Item | Evidence | Class |
| --- | --- | --- |
| Published per-acre cut rate | `src/farmbench/engine/labor.ts:19` (`cut_flowers: 12`, `sunflower_flowers: 8`) | source-verified |
| Stem-based booked hours `flowerCutBookedHours` | `src/farmbench/engine/labor.ts:26` | source-verified |
| Acreage-based `flowerCutHoursForAcres` | `src/farmbench/engine/labor.ts:193` | source-verified |
| Hand-harvest requirement (crew 4 / 12h) | `src/farmbench/engine/scheduler/capacity.ts:180` | source-verified |
| Labour-system counts cut hours per order | `src/farmbench/engine/labor-system.ts:567` | source-verified |
| Daily cycle applies `dailyLaborCycle` on booked hours | `src/farmbench/engine/labor-system.ts:742` | source-verified |
| `HOURS_PER_ORDER_PHASE_TICK` fallback | `src/farmbench/engine/labor.ts:481` | source-verified |
| Per-cut posting `postFlowerCutLabour` (hours, shift cap, pay) | `src/farmbench/engine/labor.ts:233` | source-verified |
| Completion uses posting hours or acreage fallback | `src/farmbench/engine/crop-completion.ts:1527` | source-verified |

Per-cut hours are real and durable, but the posting is keyed by `crop:year:cut` only (`src/farmbench/engine/labor.ts:210-216`), not by field: a second field of the same flower crop at the same cut number reuses the first posting and books no hours or pay (NEW-01). Verdict: **functional for hour derivation within one field; partial across fields**; the binding defect is that the posting does not require a qualified cutter (FCC-02).

## Stage 5 - Fatigue, recovery and overtime

| Item | Evidence | Class |
| --- | --- | --- |
| `fatigueGainForHours` (5 per hour above 8) | `src/farmbench/engine/labor.ts:163` | source-verified |
| `updateWorkerDay` accrues fatigue + pay | `src/farmbench/engine/labor.ts:171` | source-verified |
| Overtime multiplier from `OWNER_OPERATOR_BANDS` | `src/farmbench/engine/labor.ts:275` | source-verified |
| Night recovery `NIGHT_FATIGUE_RECOVERY_POINTS = 12` | `src/farmbench/engine/labor.ts:323` | source-verified |
| `workerSkillFactor` debits fatigued grading | `src/farmbench/engine/workforce.ts:1140` | source-verified |
| Safety incident rate uses fatigue and PPE | `src/farmbench/engine/labor-system.ts:254` | source-verified |

Fatigue accrues per cut and is recovered at Night; repeated cuts across bloom windows accumulate durable fatigue. Verdict: **fully functional**.
