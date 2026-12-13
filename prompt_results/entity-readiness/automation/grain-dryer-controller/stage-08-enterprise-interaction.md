# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functioning.** Drying is real and affects persisted lots; capacity is over-allocated (GD-M1).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728) |
| Control Night, no dryer | Pass | source-verified | `AUTOMATION_NO_DRYER` with `manage_storage`, state unchanged (`automation-effects.ts:593-606`) |
| Named downstream read | Pass | source-verified | settled lot moisture/value/grade persisted (`settleNightDriedLot`, 472-579); wet-holding clock cleared (523-526, 578); fuel cash posted (747-788) |
| Competes with wet-holding clocks | Pass | source-verified | `clearWetClockIfDry`; mycotoxin/heat-damage paths consume moisture (`drying.ts` heat functions, 1895-1964) |
| Not silently unserved | Partial | source-verified | no-op notes exist for missing dryer/cash/fuel (`NO_OP_EFFECT_CODES`, `automation.ts:116-126`) but `AUTOMATION_NO_DRYER_FUEL`/`AUTOMATION_NO_CASH` carry no `enablingTool` (684-703) |
| Capacity shared | **Fail** | source-verified | GD-M1, stage 5 |

## Trace

Night: bound controller -> `autoGrainDrying` -> plan each wet lot -> fuel/tank/cash gates -> settle lots -> post fuel -> burn tank. The enterprise's grain quality and cash both change; the excess capacity is the defect.
