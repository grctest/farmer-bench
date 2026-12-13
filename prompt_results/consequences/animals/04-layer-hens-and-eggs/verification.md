# Verification - layer hens and eggs

## Method

Source review only. No runtime probe was authorized, so **no dispatcher calls, seeds or state hashes are recorded**. Each row is an assertion an authorized fixed-seed probe should make, with the symbol that makes it true.

## Source-derived checks

| # | Check | Expected assertion | Authority |
|---|---|---|---|
| 1 | Opening flock | `H-001` has 60 layers, `daysSinceBirth = 126`, zero feed/water reserve | `scenario.ts#LIVESTOCK` |
| 2 | Housing cap | Buying past 1,500 head returns `HOUSING_CAP_EXCEEDED` | `registry-livestock-sales.ts:1926-1938`, `livestock-constants.ts#HERD_HOUSING_CAPS` |
| 3 | Registration | `manage_poultry action=register` seeds a laying batch without changing head | `poultry.ts#registerPoultryCycle` |
| 4 | Accrual | Each tick adds layer product units from the light/age/shell factor, never more than head | `livestock-tick-helpers.ts:542-551`, `poultry.ts#layerProductionFactor` |
| 5 | Collection books once | `collect_eggs` draws the persisted bucket and writes one deterministic lot id; a same-day retry is refused | `species-husbandry.ts:346-444` |
| 6 | No minting | Collection cannot exceed accrued units; dozens are floored | `poultry.ts#collectableEggUnits`, `species-husbandry.ts:389-392` |
| 7 | Floor-egg loss | Uncollected units age; broken/contamination shares are clamped and the union loss is deducted once | `poultry.ts:731-766`, `species-husbandry.ts:852-925` |
| 8 | Broodiness | Uncollected units per head suppress lay by at most 50% | `poultry.ts:773-793` |
| 9 | Litter decay | Night subtracts 2 points; below 40 health is debited | `species-husbandry.ts:951-960` |
| 10 | Brooder band | A recorded brooder outside 24-35 C costs health | `species-husbandry.ts:971-977` |
| 11 | Egg storage aging | A 21-day cold lot steps to `B`; a 7-day warm lot steps to `B` only when `holdingTempC` is stamped | `species-husbandry.ts:1018-1063` |
| 12 | Grade monotone | Night never upgrades a lot grade; a caller grade is ignored at sale | `species-husbandry.ts:1043-1046`, `registry-livestock-sales.ts:483-522` |
| 13 | Shell multiplier | Sale price multiplier is `min(flock shell, worst lot grade)` floored by contamination, bounded to `[0.25, 1]` | `registry-livestock-sales.ts#eggShellQualityMultiplier:253-297` |
| 14 | Contaminated lot | Lot stamped `contaminated` is quarantined and refused by `lotConsumptionBlock` | `species-husbandry.ts:426-432`, `food-safety.ts:486-495` |
| 15 | Withdrawal | Treated flock cannot book eggs until the withdrawal lapses | `species-husbandry.ts:361-374`, `livestock-health.ts#withdrawalTicksRemaining` |
| 16 | HPAI / quarantine | Infection quarantines; every live and product outlet refuses | `livestock-disease.ts:341-357`, `livestock-sale-gate.ts:536-597` |
| 17 | Depopulation | Explicit head count or `all:true` required; indemnity at the published rate | `livestock-reportable.ts#depopulationPlan` |
| 18 | Replay determinism | Same seed and action log -> identical state | `core/rng.ts#uniform`, `livestock-cohorts.ts#headDraw` |

## Replay and year-boundary assertions

- Replay: layer draws are seed/stream/day/phase-addressed and per-head draws sort ids first. Source-verified, not executed.
- Year boundary: `advancePhase` only moves the clock; litter, shell quality, uncollected units, stamps, disease, quarantine, molt state and depopulation history carry (Gate 5). Egg lots are distinct rows whose grade never rises.

## Explicit non-re-probed statements

- No `farmbench run`, dispatcher probe, test, lint, typecheck, `lat check` or provider was executed.
- Lay rates, egg multipliers and economics are source arithmetic only, not runtime-confirmed.
- The economic verdict is **not verifiable** without an authorized fixed-seed run.
