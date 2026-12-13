# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The controller competes with water rights, well capacity and pivot uniformity; those gates are real, but the auto-activation path never reaches them.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | the timer branch still runs with `controller === undefined`; no tuning, and the order path is unchanged (`automation.ts:517-684`) |
| Control Night, no power | Pass | source-verified | tuning skipped; timer branch records power unavailability (586-612) |
| Control Night, no field | Pass | source-verified | `field_missing` execution (537-548) |
| Water right / well / burst gates at completion | Pass | source-verified | `water-rights.ts#applyIrrigateCompletion` (1670+): burst gate, `ensureFieldWater`, no-right notice with `buy_water_right` |
| Pivot uniformity read | Pass | source-verified | `water-rights.ts#pivotUniformityFactor` (907-926), settlement at 1811 |
| Named downstream read of tuning | Pass | source-verified | same as above; alerts `observe-alerts.ts:3389,3420` |
| Named downstream read of timer | Pass | source-verified | completion adds `mm` to field/zone soil water (`crop-zone-commit.ts:1475-1505`; `water-rights.ts:1670+`) |
| Failed controller not silently unserved | Partial | source-verified | `AUTOMATION_NO_PIVOT` has no enabling tool (424-434); auto-activation failure is reported as success (IC-H1/IC-L7) |

## Trace

The controller and the timer are separate seams: tuning improves `pivotUniformityPct` (which scales applied water at settlement), while the timer creates the `irrigate_run` order whose completion consumes water rights and writes soil water. Conflating them would overstate either; this audit keeps them separate.
