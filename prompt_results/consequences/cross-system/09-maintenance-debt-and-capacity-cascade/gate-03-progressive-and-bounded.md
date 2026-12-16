# Gate 3 - Progressive and bounded

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Bounded: `src/farmbench/engine/machinery.ts#applyMachineWear` caps wear at 5 points/pass; `#breakdownHazard` caps at 0.25 and `#machineBreakdownProbability` at 0.6; `#machineryNeglectUpliftPct` proxies debt points from overdue hours (cap 40); `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` posts one integer-cent accrual per `(year,day,phase)` and caps the year at 53 weekly accruals.
- **Gap F-09-01 (Medium)**: `src/farmbench/engine/machinery.ts#machineHoursUntilService` computes `lastServiceEngineHours ?? engineHours`, so a machine with a missing service baseline reports a full 100 hours remaining and `#machineServiceOverdue` is false. Opening and purchase paths do stamp the baseline (`src/farmbench/engine/scenario.ts:604`, `src/farmbench/tools/registry/machinery.ts:1873`), so this bites legacy/restored or hand-built state. It contrasts with `src/farmbench/engine/calibration.ts#calibrationOverdue`, which treats a missing record as overdue from day one (committed-artifact, `lat.md/engine-support.md`).
- **Gap F-09-02 (Medium)**: the annual upkeep cap is recomputed from the *current* debt points; a falling debt load can push the cap below the cumulative posted total (`max(0, cap - cumulative)` = 0), silently stopping accrual for the rest of the year.
- No unbounded integer or arbitrary reset was found.
