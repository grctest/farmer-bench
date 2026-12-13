# Gate 3 — Progressive and bounded

Wear, hazard, exposure loss and debt grow under clamps, in integer cents, with no instant reset. Evidence class: **source-verified**.

| Quantity | Progression | Bound | Authority |
|---|---|---|---|
| Wear per pass | `hours × wearFactor × 0.1 × weather × (1 + overload)` | ≤ 5 condition points per call | `machinery.ts#applyMachineWear` |
| Weather wear | mud ×2.5, frozen ×1.6, forced work ×1.5 | rounded to 4 dp | `#weatherWearMultiplier` |
| Cold wear | ×4 in freezing season | fixed | `#COLD_WEAR_MULTIPLIER` |
| Breakdown hazard | `0.01 + 0.15 × condition loss × hours factor` | ≤ 0.25 standalone, ≤ 0.6 combined with neglect/cold | `#breakdownHazard`, `#machineBreakdownProbability` |
| Neglect uplift | 10 debt points per 100 overdue hours, capped 40 | bounded | `#machineryNeglectUpliftPct` |
| Header hazard | `0.015 + 0.18 × condition loss × hours/6` | ≤ 0.25 | `#headerBreakageHazard` |
| Tillage implement break | seeded per night | ≤ 0.12 | `machinery-system.ts#tillageImplementBreakageHazard` |
| Work rate | 0 below 40 condition, 0.8→0.9 in 40-69, 1 at 70+ | [0,1] | `#machineWorkRateFactor` |
| Cold-start risk | 0 with winter diesel, else 0.25 upset | fixed | `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` |
| Fuel reserve | never below 5 L; dry when burn exceeds usable | hard floor | `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L` |
| Deferred-upkeep debt | 100 c per debt point per week, prorated daily | 53 weekly accruals/year | `finance-upkeep.ts#applyUpkeepDeferredAccrual`, `#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP` |
| Repair cost | resale-at-condition × gain / 100 (direct) or full basis × gain / 100 (shop) | floor 1 cent (direct) | `machinery.ts#repairQuoteCents` |
| Downtime | 2-4 base + parts − express − yard | ≥ 1 day | `#repairDowntimeDays` |

Progression is monotone: wear only subtracts condition, engine hours only add, debt markers only accumulate within a year, and parts lead times only advance the calendar. The only resets are paid: service clears the hour/distance clocks and (see F09-02) condition, and repair raises condition by the paid gain.

## Verdict

Gate 3 passes for boundedness. The cost-per-gain progression is not monotone in the farm's favour at low condition (F09-01): the cheaper the machine, the cheaper the next point of condition.
