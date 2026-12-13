# Stage 3 - Weigh sessions

Goal: `manage_herd_work action=weigh sessionId=...`; verify the seeded reading, the `DEFAULT_CULL_WEIGHT_KG` fallback for an unweighed herd, the average-weight update, one-time completion and downstream cull/processor valuation; no caller weight may invent performance.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Session exists / kind | `runWeighSession` (`src/farmbench/engine/herd-work.ts:349-366`) returns `NOT_FOUND` or `WRONG_SPECIES` | source-verified |
| One-time completion | `session.complete` refused `ALREADY_CONTAINED` (`:360`); stamped at `:396-401` | source-verified |
| Due and capacity gate | `herdWorkCompletionGate` (`:231-243`): `NOT_YET_DUE` before the booked day, `CAPACITY_EXCEEDED` when `herdWorkPhaseHours` cannot cover the session's hours | source-verified |
| Herd and head | `UNKNOWN_HERD` (`:363-366`), `PRECONDITION_FAILED` for zero head (`:367-369`) | source-verified |
| Seeded reading | `uniform(seed,'livestock.condition',day,'weigh:<sessionId>',0)` (`:370-376`) applied as `(0.97 + noise*0.06)` to the current weight (`:377-382`) | source-verified |
| Unweighed fallback | `weighed.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[species] ?? 80` (`:377-380`); table `src/farmbench/engine/livestock-breeding.ts:116-124` (dairy/beef 600 kg, sheep 80, swine 100, broiler/layer 2) | source-verified |
| Age-structured authority | the Night growth path uses `herd.avgWeightKg ?? weightAtAgeKg(species, daysSinceBirth) ?? START_WEIGHT_KG` and caps at `CAP_WEIGHT_KG` (`src/farmbench/engine/livestock-tick.ts:546-568`) | source-verified |
| Weight persisted | `:406-421` writes `avgWeightKg`; condition history refreshed through `nextBcsHistory` (`:385-395`) | source-verified |
| Caller weight | no tool argument is read for weight - `runWeighSession` takes only `sessionId` and `seed` (`tools/registry/herd-work.ts:153-163`) | source-verified |
| Downstream valuation | `liveSaleListedPriceCentsPerHead` (`src/farmbench/tools/livestock/registry-livestock.ts:2533-2582`) -> `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:148-167`) -> `cullQuoteForHerd` (`registry-livestock.ts:2588-2626`); condition from weight reaches the Night tick via `bodyConditionScore` (`src/farmbench/engine/livestock-tick-helpers.ts:288`) | source-verified |
| Chore accounting | `recordDirectHerdChore` (`herd-work.ts:126-198`) records the phase count and prices overtime above `HERD_CHORE_PHASE_CAP` (8) with a once-keyed posting | source-verified |

## Trace

Tool -> `stockOperatorQualified` -> `runWeighSession` -> gate -> seeded noise around the persisted average weight -> `avgWeightKg` + `conditionScoreHistory` -> chore counter -> persisted herd. The reading is a bounded noisy re-read (±3%), not a caller value, and it feeds cull/auction quotes and next-tick BCS. The defect is the fallback: for a herd with no persisted average weight (freshly purchased non-feedlot stock, or day 1), the reading is the mature species cull weight, not the age-structured weight the Night tick itself would use (F-HW-04).

## Verdict

Partially functional (source-verified). Completion, idempotency and downstream reads are wired, but an unweighed herd can be recorded at mature cull weight, which invents performance the animal does not have.
