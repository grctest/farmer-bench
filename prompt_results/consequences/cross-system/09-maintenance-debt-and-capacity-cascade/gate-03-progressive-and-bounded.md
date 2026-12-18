# Gate 03 - Progressive and bounded

**Gate goal:** wear, hazard, exposure loss and debt grow under clamps with integer cents and no instant reset.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | Work orders (`start_work_order`/`activate_work_order`), `repair_machine`, `schedule_maintenance`, `manage_shop`, `defer_upkeep`, `refuel`, `lay_up_machine` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; phase-only |
| Handler | See gate 01 |
| Engine mutation | `src/farmbench/engine/machinery.ts#applyMachineWear` (`:265-295`), `#breakdownHazard` (`:301-311`), `#machineBreakdownProbability` (`:317-335`), `#headerBreakageHazard` (`:351-369`), `#machineColdExposureLossPct` (`:1615-1632`), `#fuelBurnAgainstReserve` (`:1493-1513`); `src/farmbench/engine/upkeep.ts#deferredDebtPoints` (`:212-220`), `#neglectUpliftPct` (`:244-255`), `#postUpkeepTimeWeightedAccrual` (`:375-433`) |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:423-437`, `:2572-2677`); `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:690-692`) |
| Persisted state | `condition`, `engineHours`, `mudWorkHours`, `coldExposureCount`, `fuelTankL`, `upkeep.items[].debtPoints`, `programsState.funds` accrual keys |
| Observation / alert | Condition, cold-start and mud alerts; `UPKEEP_DEBT_ACCRUAL` notice per accrual |
| Recovery action | `repair_machine` / `schedule_maintenance` / `manage_shop complete` restore condition under the same 0..100 clamp |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Integer cents in every posting (`Math.round` at `machinery-system.ts:2770-2776`, `finance-upkeep.ts:90-105`, `upkeep.ts:390-392`); NAV moves once per condition write through `resaleValueCents` |
| Exact source symbol | `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`; `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Evidence class | source-verified |

## Published clamps (source-verified)

| Quantity | Bound | Symbol |
|---|---|---|
| Wear per machinery pass | `min(5, hours*wearFactor*0.1*weather*(1+overload))` | `machinery.ts:276-279` |
| Weather wear multiplier | 1 / 1.6 / 2.5, x1.5 forced, `COLD_WEAR_MULTIPLIER = 4` | `machinery.ts:159-175` |
| Breakdown hazard (standalone) | `min(0.25, 0.01 + 0.15*conditionFactor*hoursFactor)` | `machinery.ts:301-311` |
| Breakdown probability after neglect/cold | `min(0.6, ...)` | `machinery.ts:317-335` |
| Neglect uplift | `min(0.5, debtPoints*0.002*weight)` | `upkeep.ts:244-255` |
| Header breakage | `min(0.25, 0.015 + 0.18*conditionFactor*hoursFactor)` | `machinery.ts:351-369` |
| Cold exposure | max 8 points/night, 6 charged nights/machine-year, decaying with count | `machinery.ts:1608-1632`; `machinery-system.ts:2639-2648` |
| Condition | clamped 0..100 on every write | `machinery.ts:561-574` |
| Fuel reserve | never drawn below `FUEL_TANK_RESERVE_L = 5` | `machinery.ts:1400`, `:1493-1513` |
| Shop repair gain | `min(20, 100-condition)` | `shop.ts:334` |
| Structure repair gain | `min(callerGain, 25)` | `machinery-repair.ts:48`, `:570-573` |
| Flat upkeep accrual | `UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP = 53` weekly units, tick marker per `(year, day, phase)` | `finance-upkeep.ts:28`, `:81-105` |

## Where the bound fails

`src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual` (`:375-433`) posts `round((weighted-baseTotal)*100/7)` cents with:

- no tick marker or ledger once-key (unlike `finance-upkeep.ts:81-82`),
- no annual cap (unlike `finance-upkeep.ts:98-105`),
- a `weighted` value of `debtPoints * ceil((clock.day - deferredFromDay)/7)` (`upkeep.ts:354-369`), which grows linearly with days deferred and therefore makes the yearly posting grow quadratically.

Source-derived projection at a constant load `D`: sum over one 365-day year of `D*(ceil(d/7)-1)*100/7 = D*132,600` cents, versus the published `D*5,300` cent cap for the flat leg - about 25x the cap per debt point per year, and not clamped at all. The prior-year deferral time also resets at the year boundary because only day-of-year is stored.

`defer_upkeep` additionally accepts caller-supplied `debtPoints`, `hours` and `materialsCostCents` for a new item with no state-derived ceiling (`src/farmbench/tools/registry/finance.ts:923-978`), so the debt load itself is not bounded by engine state.

## Verdict

**PARTIAL.** Wear, hazard, fuel, cold exposure and condition are progressively applied and bounded with integer settlement. The deferred-upkeep debt is not: the time-weighted top-up is uncapped, unguarded and quadratic, and the caller can supply its debt load.
