# Stage 9 — NAV, write-down and scoring

**Result: Functional.** A registered generator is carried once inside the structures bucket, written down with condition and failure, and restored on repair; the power-continuity NAV bucket is an opt-in producer, not a default credit.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Single pricer | `max(0, round(registrationCost × condition/100) − (failed ? repairCost : 0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| Basis | published registration quote (100,000c for a generator) | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Aggregation | summed into `structures` exactly once | `src/farmbench/engine/scoring.ts:818-830` | source-verified |
| Audit sub-bucket | repeated in the breakdown, excluded from totals | `src/farmbench/engine/scoring.ts:1004-1045` (`:1036-1039`) | source-verified |
| Both bases | bucket follows the structures haircut per basis | `src/farmbench/engine/scoring.ts:918-926` | source-verified |
| Restored on repair | condition 100 / failed false → full basis | `src/farmbench/engine/infrastructure-assets.ts:996-1052` | source-verified |
| Power-continuity bucket | `applyPowerAvailabilityBucket` is a real producer only when `enablePowerAvailabilityBucket` is set; otherwise the field is absent and priced neutral | `src/farmbench/engine/power-system.ts:191-232`; `scoring.ts#environmentalQualityBreakdown` (per `lat.md/scoring.md`) | source-verified |
| Availability formula | coverage × endurance from `generatorUsable`, infrastructure factor, installed load and fuel | `src/farmbench/engine/power-system.ts:196-216` | source-verified |
| Uptime signal | `uptimeConditionAdjustment` (not a NAV bucket) is 0 when backup fails during an outage | `src/farmbench/engine/scoring.ts:1215-1235` | source-verified |

## Trace

Registration: cash −100,000, structures +100,000 → NAV flat. A failed generator: −15 condition (inspection/night) plus a repair-cost failed mark in the same bucket; during an outage it also zeroes the power-continuity factor when the flag is on and the uptime signal always. Repair: −15,000 cash, bucket to 100,000, backup usable again.

## Assessment

The infrastructure asset reduces NAV exactly once through the one structures bucket, restored on repair. The power-continuity NAV bucket has a genuine producer but is opt-in; this audit does not credit it in a default run. No generator-specific NAV double count was found.
