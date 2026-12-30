# Stages overview

| Stage | Status | Key finding |
|---|---|---|
| 01 Identity and profile | Fully functional | `soybean_aphid` values match prompt |
| 02 Pressure and infection model | Partially functional | seeded/bounded; disease math correctly excluded |
| 03 Advisory separation | Fully functional | `pestDegreeDayPressure`/`pestDailyGrowth`/`projectResistanceTrajectory` advisory; `pestLossBand` settles |
| 04 Live settlement | Partially functional | F-01: harvest band gated on disease pressure |
| 05 Threshold and treatment | Partially functional | threshold live; F-05 double charge |
| 06 Crop loss and quality | Partially functional | yield via quality integral; grade unaffected; band not realised |
| 07 Resistance across seasons | Fully functional | live streak/accrual/gate, carries across years |
| 08 Beneficial and wildlife | Fully functional | live suppression; `beneficialFieldFactor` advisory |
| 09 Observation and alerts | Partially functional | F-04 stage window, F-06 dead forecast, F-07 payload |
| 10 Failure modes and recovery | Partially functional | F-03 weather-wash not applied to efficacy |
| 11 Profit, invariants, repeatability | Not verifiable | no runtime probe; source arithmetic inconsistent |

**Overall verdict: Partially functional.**

Evidence class for every row: source-verified; no runtime probe was executed.
