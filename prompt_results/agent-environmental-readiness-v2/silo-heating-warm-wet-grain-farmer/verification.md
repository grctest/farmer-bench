# Verification — silo-heating warm-wet-grain farmer

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days.
Runtime: **not re-probed**. No dispatcher probe authorized.

## What was verified

- Shared grain and oilseed gates: `src/farmbench/engine/storage-logistics.ts:998-1041`.
- Oilseed flag reaches every live caller: `market-system.ts:557`,
  `drying.ts:1372`, `infrastructure-assets.ts:2808`.
- Night bushel loss is real, not notice-only: `market-system.ts:571-597`.
- Notice realized loss derives from the same bushels: `market-system.ts:581-595`.
- Readout publishes moisture, wet hours, limit and heating flag:
  `observe-views-slices.ts:167-211`.
- `siloHeatingRiskLots` has no live caller: grep shows only the definition and
  a unit test reference.

## What was not verified

- Fixed-seed warm-wet vs aerated counterfactual (no runtime).
- Whether the proposed event would roll if implemented.

## Queries run

- `siloHeatingRisk|siloHeatingLossBu|SILO_HEATING_OILSEED_THRESHOLDS|siloHeatingRiskLots`
- `PROVISIONAL_WARM_GRAIN_TEMP_C`
- `silo_heating` (in `*.ts` and `*.json`)
- `grainTemperatureC`
- `wetHoldingHours\s*[:=]`

## Evidence summary

Threshold and Night-loss stages are fully functional. Orientation, mitigation
and the event half of profit are partial. The oilseed-gate caveat from the prompt
is stale; the temperature hardcode is real.
