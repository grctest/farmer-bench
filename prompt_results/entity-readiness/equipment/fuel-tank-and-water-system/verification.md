# Verification — fuel tank / water system

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime behaviour: **not re-probed** (no dispatcher probe authorized)

## Evidence-class summary

| Class | Count | Notes |
|---|---|---|
| source-verified | 5 findings + all stage claims | current source read with file:line |
| committed-artifact | 0 | prior reports not used to establish status |
| runtime-probed | 0 | no run |
| historical | 1 | the post-remediation caveat that no High/Critical remains was rechecked, not trusted |

## Queries used (rg / grep patterns)

- `dieselQuoteCentsPerL|machineFuelBurnL|FUEL_TANK_RESERVE_L|resaleValueAtCondition|auctionRealisedGrossCents`
- `scheduleFuelDelivery|repairStructureToolEntries|lay_up_machine|repairToolEntries`
- `waterSystemStatus|waterFreezeFraction|applyStructureWeatherDamage|protectAssetsFromFlood|applyStructureConstruction`
- `fuel_delivery`, `USED_MACHINE_HOURS|USED_MACHINE_CONDITION`, `heatedTroughs|heated_troughs`
- `fuel_tank|water_system|STRUCTURES`

## Verified

- Both utilities are distinct `StructureState` rows with the stated
  capacity/condition/resale (`scenario.ts:145-159`).
- 120¢/L, 15¢/L, 2%@500 L, 5%@1000 L and +20¢/L are live constants/paths
  (`fuel-pricing.ts:15-54`, `machinery.ts:1295`).
- Next-morning dated delivery with horizon guard and single claim
  (`machinery-logistics.ts:1110-1131`, `machinery-system.ts:1079-1143`).
- 5 L reserve floor (`machinery.ts:1399-1419`) and low-reserve notice
  (`machinery-system.ts:2275-2304`).
- Freeze, heated troughs and failed-supply gating (`water-operations.ts:247-296`,
  `livestock-tick.ts:409-438`).
- Storm damage and flood protection reach structures
  (`events.ts:986-1183`, `infrastructure-assets.ts:1233`, `:1569`).
- Condition-priced resale, single settlement and NAV bucket
  (`structures.ts:122-229`, `scoring.ts:798`).

## Not verified

- No runtime probe: delivery settlement, repair-after-construct, a freeze
  winter and a flood year were not executed.
- Economic viability and second-year repeatability: source arithmetic only.
- Whether the construct prerequisite for `repair_structure` is intended design
  or an oversight; recorded as FTW-01 on the evidence available.

## Source-derived arithmetic

Diesel delivered cost for L litres at quote Q: `L × (max(120,Q) + 15) ×
(1 − tier(L))`. Burn is `hours × rate × (1 + uplifts)`. These prove
consistency, not dispatcher success.
