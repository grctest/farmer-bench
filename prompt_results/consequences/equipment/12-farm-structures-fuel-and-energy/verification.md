# Verification - farm structures, fuel and energy

## Source-derived checks (performed)

- `scenario.ts#STRUCTURES`: barn 2,000 sq ft / 70 / 2,500,000c; machine shed
  3,000 / 70 / 2,000,000c; hopper bin 1,000 bu / 70 / 800,000c; fuel tank
  2,000 L / 80 / 300,000c; water system / 70 / 500,000c; perimeter fence 40 ac /
  60 / 400,000c. Opening diesel lot clean, summer grade.
- `infrastructure-assets.ts`: `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`,
  `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`, `SANDBAGGING_COST_CENTS = 25_000`,
  `STRUCTURE_FAILED_CONDITION_PCT`, `protectAssetsFromFlood`,
  `applyFloodAssetExposure`.
- `power-system.ts`: `GENERATOR_FAILED_CONDITION_PCT = 20`, `MAX_OUTAGE_DAYS = 30`,
  `generatorUsable`, `powerAvailable`, `lowGeneratorReserveAlert`.
- `greenhouse-climate.ts#GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS = 1_500`.
- `machinery-system.ts#applyYardTankLeak` draws `fuelTankLeakLitres` but
  `fuel-pricing.ts#postFuelTankLeakCostOnce` prices `tankLeakLossLitres`
  (different formula) - the basis of F-12-01.

## Positive/negative scenarios (source-derived)

- N: storm damage -> capped write-down; P: sandbag before -> lower exposure.
- N: failed bin -> spoilage; P: repair -> factor clears.
- N: outage without generator -> automation paused; P: generator + fuel ->
  automation runs.
- N: contaminated fuel -> refused at every outlet; P: clean lot -> normal.

## Replay / year-boundary assertions

- Decommission liability once booked and once discharged; energy settlements
  once per site-year; storm and outage stamps persist.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
