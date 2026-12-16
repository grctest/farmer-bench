# Verification - livestock feed and milking equipment

## Source-derived checks (performed)

- `equipment.json`: tmr_mixer (75 hp, 5 L/h, 7-day), milking_parlor (6 stalls,
  28-day), bulk_tank (2,000 L, 14-day); none opening.
- `dairy-operations.ts`: `dairyBootstrapPath` (says no mixer required),
  `BULK_TANK_CAPACITY_L = 2000`, `TANK_TEMP_SAFE_MAX_C = 4`,
  `TANK_TEMP_FULL_DUMP_C = 9`, `tankCoolingOk`, `servicedCoolerCapacityCPerTick`,
  `bulkTankServiceable`.
- `tools/registry/inputs.ts#mix_tmr`: requires a delivered serviceable
  tmr_mixer; applies the calibration debit; posts fuel/wear.
- `calibration.ts#CALIBRATION_KINDS` includes tmr_mixer, thermostat,
  milking_parlor.

## Positive/negative scenarios (source-derived)

- N: mix without a mixer -> refusal. P: with a mixer -> ration lot.
- N: miss milkings -> -15% each, SCC rise. P: regular milking -> full yield.
- N: leave the tank warm -> dump share -> zero payable. P: service thermostat ->
  capacity restored.
- N: dump milk to an alternate outlet -> shared block. P: treatment withdrawal
  lapses -> sale allowed.

## Replay / year-boundary assertions

- SCC, health, tank temperature and withdrawal stamps persist; the sale gate is
  the single authority. No reset writer found.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
