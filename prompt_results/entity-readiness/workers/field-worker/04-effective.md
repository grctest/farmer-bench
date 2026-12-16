# Stage 4 - Effective

**Gate:** the intended variable changes and dependent reads consume persisted truth.

| Check | Evidence | Class |
|---|---|---|
| Fatigue formula exact | `5 * max(0, hours - 8)` capped at 100 (`src/farmbench/engine/labor.ts:163-168`) | source-verified |
| Nightly recovery 12 | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:363-366`) | source-verified |
| Skill prices work | `workerSkillFactor` (`src/farmbench/engine/workforce.ts:1190-1208`) | source-verified |
| Soil-test result matures with delay | result availability helper `soilTestResultAvailable` consumed by `field-work.ts` and nitrate credit | source-verified |

Trace: tool `soil_test`, work orders · handler field-work · mutation `field.soilTests` · Night pass · persisted records · observation field status · ledger none for tests beyond hours · symbols `fatigueGainForHours`, `soilTestResultAvailable` · source-verified.

Assessment: Pass with caveat: the exact 1-3 day latency is source-derived, not runtime-probed; and FW-01 (inverted enabling tool on a soil-test refusal) was not re-confirmed in this pass and stays historical.
