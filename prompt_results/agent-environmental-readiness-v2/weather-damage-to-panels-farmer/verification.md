# Verification — weather damage to panels

## What was verified

- `CALIBRATED_EXTREMES` and the single `extremeEnabled` call for heat dome
  (`src/farmbench/engine/calibrated-weather.ts:315-399`;
  `src/farmbench/engine/events.ts:646`).
- `hailSwathIntensity`/`hailDamageForField` (`weather.ts:1519-1573`) consumed
  by crops (`agronomy.ts:1693-1722`) but not by structures
  (`events.ts:1183-1189`, `infrastructure-assets.ts:1264-1274`).
- Infrastructure assets do apply the swath (`infrastructure-assets.ts:1304-1314`).
- Flood damage with cold-store factors (`infrastructure-assets.ts:1700-1787`).
- Structure condition writes recompute resale (`machinery.ts:521-533`) and feed
  energy capacity factor (`diversified-enterprises.ts:807-813`).
- Repair tools `repair_structure` and `repair_infrastructure_asset` exist
  (`tools/registry/machinery-repair.ts:410`, `tools/registry/infrastructure.ts:250`).

## What was NOT verified

- No runtime probe; whether seed 42 produces a damaging event in 365 days is
  unknown.
- No numeric NAV impact measured.
- Calibrated return intervals were not statistically tested against drawn events.

## Queries used

- `grep hailDamageForField|hailSwathIntensity` (`*.ts`)
- `grep COLD_STORE_FLOOD_DAMAGE_FACTOR|COLD_STORE_FLOOD_PROTECTION_FACTOR|fieldInfrastructureServiceFactor` (`*.ts`)
- `grep structureDamage|applyStormDamage|stormDamage` (`engine/*.ts`)
- `grep extremeEnabled|CALIBRATED_EXTREMES` (`engine/*.ts`)
- `grep applyStructureWeatherDamage\(` (`engine/*.ts`)
- `grep repair_structure|repair_infrastructure_asset|get_extreme_outlook` (`tools/**.ts`, `lat.md/*.md`)

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | H1, M1, M2, L1 |
| committed-artifact | 0 |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. No model
provider, no dispatcher probe, no lat CLI.
