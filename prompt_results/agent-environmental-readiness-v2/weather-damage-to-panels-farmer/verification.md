# Verification — weather damage to panels

## What was verified

- `CALIBRATED_EXTREMES` and the `extremeEnabled` call sites
  (`src/farmbench/engine/calibrated-weather.ts:315-399`;
  `src/farmbench/engine/events.ts:646`;
  `src/farmbench/tools/registry/events.ts:130`).
- `hailSwathIntensity`/`hailDamageForField` (`weather.ts:1519-1573`) consumed
  by crops (`agronomy.ts:1693-1722`) but not by structures
  (`events.ts:1183-1189`, `infrastructure-assets.ts:1261-1288`).
- Infrastructure assets do apply the swath (`infrastructure-assets.ts:1304-1314`).
- Flood damage with cold-store factors (`infrastructure-assets.ts:1698-1787`).
- Structure condition writes recompute resale (`machinery.ts:515-533`) and feed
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

## Enhancement pass

Re-verified against current source (no runtime).

- **Re-verified:** `events.ts:1174-1189`; `infrastructure-assets.ts:112-122,1255-1330`; `weather.ts:1519-1573`; `diversified-enterprises.ts:645-685,797-813`; `machinery.ts:515-533`; `scoring.ts:275-299`; `calibrated-weather.ts:315-399`; `events.ts:646`; `tools/registry/events.ts:130`; `events.ts:982-994,1046-1053`; `events.json` event ids.
- **Could not be re-verified:** whether a given seed draws a damaging storm, and the measured NAV/energy revenue impact (runtime not re-probed).
- **Grep/read queries used:** `applyStructureWeatherDamage(`; `extremeEnabled`; `stormDamagePct|lastStormDamageDay`; `energyCapacityFactor`; `STRUCTURE_DAMAGE_EVENT_IDS|STORM_DAMAGE_EVENT_IDS`; `exposurePctFor`; reads of `events.ts`, `infrastructure-assets.ts`, `weather.ts`, `diversified-enterprises.ts`, `machinery.ts`, `scoring.ts`, `calibrated-weather.ts`, `lat.md/weather.md`.
- **Evidence-class summary:** 5 findings source-verified (2 confirmed originals, 2 corrected originals, 1 new); 0 runtime-probed; 0 committed-artifact; 0 historical.

Verdict unchanged: **Partially functional**.
