# 05 — Milk and growth

## Scope

`manage_livestock` `collect`/`set_milking`/`dry_off`, `manage_dairy`
`get_dairy_status`/`cool_tank`/`service_cooler`, the milking-parlor or serviced
robotic-milker gate, Wood's lactation curve, components/SCC, tank cooling and dump,
plus `manage_livestock` `growth_curve`/`age_class` for beef and `manage_markets`
`weight`; verify persisted quality reaches settlement rather than caller labels.

## Stage verdict

**Fully functional (source-verified).** The calibrated Wood curve, components/SCC
settlement, parlor/robot gate, tank temperature/cooldown, dump and spoilage all
run and reach the milk settlement from persisted lot quality. The remaining risk is
economic (COW-01) and the dry-off alert friction (COW-07/08), not the stage loop.

## Evidence matrix

| Gate | Action | Registration → availability | Handler / engine | Persisted state | Evidence |
|---|---|---|---|---|---|
| Exposed | `collect` (milk) | `LIVESTOCK_ACTION_HANDLERS` → `collectLivestock` (`registry-livestock.ts`) | `dailyMilkKg` (`dairy-operations.ts:80`) with `woodLactationYieldLbPerDay`; parlor/robot gate | `herd.productUnits`, `milkFatPct`, `milkProteinPct`, `scc` | source-verified |
| Exposed | `set_milking` | `HUSBANDRY_ACTION_HANDLERS` | `setMilkingLivestock` (2 or 3/day; 3 lifts yield 1.15×, doubles mastitis) | `herd.milkingsPerDay` | source-verified |
| Exposed | `dry_off` | `HUSBANDRY_ACTION_HANDLERS` | `dryOffLivestock` (`registry-livestock-husbandry.ts:128`) | `herd.lactationDay = 305` | source-verified |
| Exposed | `manage_dairy get_dairy_status` | `manage_dairy` (`registry/animal-care.ts:1970`) | `bulkTankObservation`, `coolerForHerdWithTank` | read-only | source-verified |
| Exposed | `cool_tank` / `service_cooler` | same group | `COOL_TANK_COST_CENTS` 900 / `COOLER_SERVICE_COST_CENTS` 4500, `nextTankTempC` | `herd.tankTempC`, cooler capacity | source-verified |
| Exposed | `growth_curve` / `age_class` | `manageLivestockDepth` (`registry-livestock-depth.ts:200`) | `weightAtAgeKg` | read-only | source-verified |
| Exposed | `manage_markets weight` | `market-rhythm.ts:186` | `weightClassAdvice`; prefers persisted `herd.avgWeightKg` | read-only | source-verified |
| Effective | components → settlement | `milkComponentPricing` (`dairy-operations.ts:1332`) | `milkSettlementMultiplier` on Class III base | `MILK_CLASS_III_BASE_CENTS_PER_CWT` | source-verified |
| Effective | tank → dump | `dairyTankTick` (`dairy-operations.ts:594`), `headWeightedTankTempC` (:415), `tankDumpShare` (:568) | `milkSpoilageShare`, `milkAndBlock` | `herd.tankTempC` | source-verified |

## Trace detail

- **Wood's curve:** `dailyMilkKg` converts `peakYieldKg` to lb, calls
  `woodLactationYieldLbPerDay(daysInMilk, peakLbPerDay)` and applies the 3×
  frequency factor. `CALIBRATED_DAIRY` holds `lactationDays 305`, `dryPeriodDays 60`,
  `peakYieldLbPerDay`, and the `classIiiBaseCentsPerCwt` band. `dairyDryOffDue` is
  `dayInMilk >= 245`.
- **Parlor / robot gate:** `collectLivestock` requires a delivered `milking_parlor`
  machine or a serviced robotic milker bound via `set_milking`
  (`assetForRule(state, 'set_milking', herd.id)`); otherwise returns `PREREQUISITE`
  with `enablingTool: 'buy_machine'`. Stalls limit cows per session
  (`PARLOR_OVER_CAPACITY`); a same-day repeat returns `PARLOR_BUSY`.
- **Components/SCC:** `deriveMilkComponents` derives fat/protein from `daysInMilk`,
  `scc` and `mastitisCases`; `milkGrade` and `milkSettlementMultiplier` price them;
  `MILK_SCC_THRESHOLDS` gates at 750 (k cells/mL). `mastitisSccUplift` and the
  mastitis risk helpers feed the herd's `scc` on Night.
- **Tank cooling and dump:** `nextTankTempC` adds ambient conduction and a failure
  rise, subtracts the serviced cooler capacity; `TANK_TEMP_SAFE_MAX_C` 4,
  `TANK_TEMP_FULL_DUMP_C` 9, `TANK_TEMP_RISE_PER_TICK_C` 3.
  `headWeightedTankTempC` owns the tank aggregate; `tankDumpShare` and
  `milkSpoilageShare` reduce the sale value; `bulkTankObservation` is the single
  temperature authority shared by `get_dairy_status` and the sale gate.
- **Settlement from persisted truth:** `sellLivestockProduct` reads
  `settledMilkPricingFromLots` (collection-time fat/protein/SCC/`netMultiplier`)
  before falling back to herd components, then applies `milkPayableCeiling(outlet)`
  (1.25 processor). The catalog base is 19 c/lb, matching the Class III midpoint.
- **Beef growth:** `weightAtAgeKg` + `age_class` read the species growth curve;
  `manage_markets weight` assesses a herd's persisted average weight, requiring a
  caller weight only when no herd is selected.

## Gaps

- `dry_off` cannot be invoked successfully in the 245-305 window (COW-08) and the
  dry-off alert repeats with a refusing tool (COW-07).
- No fixed-seed 365-day milk margin (COW-01).
