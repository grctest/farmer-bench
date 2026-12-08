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

## Enhancement pass

Re-verified in current source (runtime not re-probed; seed 42, current ruleset,
"standard diversified farm", 365 days):

- Pricing floor/discount: `fuel-pricing.ts:15-23,42-55` (FTW-05).
- Yard capacity gate: `machinery.ts:1292` and `machinery-logistics.ts:1267-1286`
  (FTW-02).
- Delivery scheduling: `machinery-logistics.ts:1165-1244` with callers
  `:1039`, `:1296` (FTW-04).
- Module-private structures: `scenario.ts:119` (FTW-03).
- Water failure message: `livestock-tick.ts:409-448`,
  `water-operations.ts:247-297`, `machinery-repair.ts:460-499`, and the direct
  repair action `registry-livestock.ts:2311-2362` (FTW-01 corrected).

Could not verify: delivery settlement, repair-after-construct, a freeze winter
and a flood year (runtime not re-probed); profitability and second-year
repeatability.

Queries used: `YARD_TANK_CAPACITY_L`, `scheduleFuelDelivery`,
`fuelDeliveryCostCents`, `waterSystemStatus`, `repair_structure`,
`waterAction`, `STRUCTURES`, `DIESEL_PRICE_CENTS_PER_L`.

Evidence classes: source-verified (all re-checked claims); runtime-probed
none; committed-artifact none; historical none.
