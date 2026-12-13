# Stage 5 - Burn accounting

Source-only: no probe. Claims **source-verified**.

| Element | Source | Detail |
| --- | --- | --- |
| Work-order hours | `scheduler/index.ts#postWorkOrderCosts` (line 2053) | Receives `burnLitres` and `wearHoursValue` from the scheduler's progress plan. |
| Fuel burn | `machinery.ts#machineFuelBurnL` (live callers `machinery-system.ts:416,941`, `inputs.ts:972`) | Burn from hours, rate, uplift. |
| Terrain/calibration uplift | `terrainFuelUplift`, `regimeFuelUplift`, soft-tyre uplift (`machinery-system.ts:395-413`) | Applied to the burn. |
| Weight uplift | `machineWeightFuelUpliftPct` - live callers `machinery-system.ts:1021`, `machinery.ts:2712,2744` | Loaded machines burn more. |
| Reserve draw | `fuelBurnAgainstReserve` (`machinery-system.ts:428`) | Dry when the burn would breach the 5 L reserve; the machine id joins the `dry` set. |
| Dry-order pause | machinery system pause path; scheduler `FUEL_RESERVE_LOW`/dry-order pause | The order pauses rather than running dry; a refuel + reactivate resumes. |
| Ledger cost | `postWorkOrderCosts` posts `fuel` debit / `inventory` credit when a tanked machine burns (regime), else `fuel`/`cash` at the delivered price. | One posting per completion. |
| Machines without `fuelTankL` | `regimePosting` is undefined -> cash-priced fallback `deliveredFuelPriceCentsPerL(burnLitres, dieselCentsPerL)`. | They still pay the same quote but do not draw yard inventory; the regime is not evaded, only the tank draw is skipped. |
| Quote parity | Both paths call `dieselQuoteCentsPerL`; the burn path reuses `deliveredFuelPriceCentsPerL`. | Parity holds (prior F1 not reproduced). |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass (low-reserve alert), Settled pass, Repeatable pass.

Stage verdict: **fully functional**.

Note: the burn path prices the fuel at the delivered price (including the 15c/L delivery fee and any bulk tier for the burn volume) even when the litres came from stock bought earlier; that is a policy choice, consistent across paths.
