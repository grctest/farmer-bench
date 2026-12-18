# Stage 5 — Milk / growth

**Verdict: Partially functional.**

The dairy chain is technically present end to end: a delivered milking parlor or a serviced
robotic milker gates collection, the Wood lactation curve drives nightly production, dry-off at
day 245 stops it, SCC/mastitis/withdrawal/tank temperature gate the lot, and the component/SCC
multiplier settles at sale. The significant problem is that the calibrated Class III base is
only ever a denominator for multipliers: actual milk revenue is the catalog 42 c/lb quote times
the multiplier, and 42 c/lb is $42/cwt against a calibrated $18.50/cwt base. Beef growth uses
live `weightAtAgeKg` and the market weight read.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_livestock action=collect|set_milking|dry_off`; `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts:1922`, actions `bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis`, `clean_spill`, `repair_fire`, `get_dairy_status`); `manage_livestock action=growth_curve|age_class` (`registry-livestock-depth.ts:199`); `manage_markets action=weight` (`src/farmbench/tools/registry/market-rhythm.ts`) | source-verified |
| Reachable | Pass | Collect needs a delivered `milking_parlor` machine or `assetForRule(state,'set_milking',herd.id)` (robot). A missing parlor returns `PREREQUISITE` with `enablingTool:'buy_machine'`; a leased-in parlor past term returns `PREREQUISITE` naming `lease_machine`; over-capacity returns `PARLOR_OVER_CAPACITY`, same-day overbooking `PARLOR_BUSY`; a grounded/laid-up parlor `MACHINE_OUT_OF_SERVICE`. Bound-tank failures return `COOLER_UNAVAILABLE` | source-verified |
| Executed | Pass (code) | Collection: `collectLivestock` (`registry-livestock.ts:1194`). Night production: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` calling `dailyMilkKg` → `woodLactationYieldLbPerDay` (`src/farmbench/engine/calibrated-livestock.ts:363`). Tank: `dairyTankTick`/`nextTankTempC` (`dairy-operations.ts:661,207`) on the Night tick. Dry-off: `dairyDryOffDue` (`calibrated-livestock.ts:451`) in the tick and `shouldDryOff` (`dairy-operations.ts:1109`, default dry period 60 → day 245). Growth: `weightAtAgeKg` is called by `livestock-cohorts.ts`, `livestock-detail-tick.ts` and the sale gate | source-verified |
| Effective | Partial | Yield is Wood's curve at calibrated peak (85–100 lb/day band, midpoint → kg), ×1.15 for three milkings, × missed-milking factor (15% per missed session), × TMR bonus, × mastitis and parlor-condition factors. SCC decays 25%/night when no mastitis and mastitis pressure is seeded from missed milking and bedding staleness. Milk is blocked for withdrawal, SCC ≥ 400k and warm tank; the component/SCC multiplier is applied **once at sale** (`milkSettlementMultiplier` → `milkComponentPricing`). But in the sale path `MILK_CLASS_III_BASE_CENTS_PER_CWT` is used only to normalize the fat/protein/SCC adjustments; the revenue base is `product.base_price.amount_cents` = 42 c/lb (`src/farmbench/catalog/data/products/livestock.json`), whose own note says "$19/cwt anchor ~42c/lb" — 42 c/lb is actually $42/cwt, and the calibrated base midpoint is 1,850 c/cwt ($18.50) | source-verified (arithmetic) |
| Observable / recoverable | Partial | `get_herd_status` publishes lactationDay, SCC, tank temp, mastitis, missed milkings, milkings/day, dairy block; `manage_dairy get_dairy_status` publishes tank temperature, installed vs required cooler capacity, graded dump share and bound machine. The `get_herd_status` dairy `dumpShare` is `>3 °C ? 1 : 0` rather than `tankDumpShare` (graded 4→9 °C), so it disagrees with both `get_dairy_status` and the sale gate | source-verified |
| Settled / durable | Partial | Collect books an inventory lot (`inventory` debit / `livestock_sales` credit) at catalog value and persists the lot's milk quality; sale settles `cash`/`inventory` and the margin to `livestock_sales` once (`livestockSaleBookValueEntries`). Night dump posts a real loss through `dumpedMilkLossCents` (`livestock-tick.ts:628`). Bulk-tank occupancy is in litres (`bulkTankOccupancyLitres`), so a sale frees space | source-verified |
| Repeatable / economical | Not re-probed | No 305-day lactation executed. Source arithmetic: 365-day horizon minus 283-day gestation leaves 82 days to calve for a full lactation; a purchased lactating cow is the only way to get most of a lactation in year one | source-verified (arithmetic) / not re-probed |

## Full trace

1. **Acquire dairy**: `buy_livestock species=dairy_cow` seeds herd `lactationDay` (caller may pass `lactating`/`lactationDay`) and starter reserves.
2. **Enable milking**: `buy_machine` a `milking_parlor` (lead time), or `buy_automation` a robotic milker; `manage_dairy bind_tank` binds a delivered `bulk_tank` as cooler + 2,000 L gate; `manage_dairy service_cooler` sets capacity against ambient heat. `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath` publishes this path.
3. **Mix ration**: `mix_tmr` with hay/silage/cattle-grain/mineral-mix; `evaluateRation` scores it; a label-only TMR is 0.75.
4. **`manage_livestock action=collect product=milk`** → `collectLivestock`:
   parlor/robot gate → session/stalls/worker → machine condition → calibration → bound tank
   serviceable → milk hold / antibiotic screen → per-head withdrawal gate (`saleGateForHerd`)
   → `milkAndBlock` (withdrawal/SCC 400/tank temp) → `deriveMilkComponents` +
   `milkComponentPricing` (skill factor from the bound milker) → lot at catalog value →
   parlor wear/breakdown roll → milking wage if a hired milker.
5. **Night**: `advanceHerdForTick` increments `lactationDay`, decays SCC, rolls mastitis from
   missed sessions and bedding, applies `dairyDryOffDue` (245) to stop production, ticks the
   tank (`nextTankTempC` with ambient), zeroes `productUnits` on a full dump and posts the
   dump loss, raises the `DRY_OFF` notice at the 245 boundary.
6. **`manage_dairy action=get_dairy_status|cool_tank|service_cooler|treat_mastitis|clean_spill|repair_fire`** → `animal-care.ts` handlers; each paid action posts to `repairs`/`veterinary` and consumes one incident/phase.
7. **Sale**: `sell_product product=milk` → `sellLivestockProduct` (`registry-livestock-sales.ts:476`): lot quality is frozen at collection (`aggregateMilkLotQuality`, `blendMilkSettlementMultiplier`), then `milkOutletBlock` grades tank temperature/SCC/antibiotic once, dump and spoilage shares are applied, and the component/SCC multiplier settles on the catalog quote.
8. **Beef growth**: `manage_livestock action=growth_curve|age_class` reads `weightAtAgeKg`/`ageClass`; `manage_markets action=weight` uses persisted herd weight; the Night `finalizeHerdTick` gains weight from quality-adjusted reserve feed, winter forage and pasture intake.
9. **Ledger/NAV**: collect (inventory/livestock_sales), sale (cash/inventory + margin), dump loss (`losses`/`livestock` or equivalent posted by the tick helper), cooler/mastitis repairs (`repairs`/`veterinary`).

## Findings and leads

- **High (F-05-03)**: milk price authority conflict. The catalog quote (42 c/lb = $42/cwt) is
  the settlement base; the calibrated Class III base (1,750–1,950 c/cwt) only forms the
  multiplier. The catalog note's "$19/cwt ≈ 42c/lb" is arithmetically wrong (a cwt is 100 lb).
  Revenue is roughly 2.2× the calibrated base before any multiplier.
- **Medium (F-05-01)**: `get_herd_status` dairy `dumpShare` disagrees with `tankDumpShare`.
- **Medium (F-05-04)**: `dryOffLivestock`
  (`registry-livestock-husbandry.ts`, handler `dry_off`) zeroes `productUnits` without a dump
  notice or ledger loss and sets `lactationDay` to 305 instead of `DAIRY_DRY_OFF_LACTATION_DAY`
  (245). Uncollected milk disappears silently.
- **Low**: collect prices the SCC block with the flat `calibratedPeakYieldKg()` while the tick
  uses genetics-adjusted `dairyPeakYieldKgForHerd`; the block decision does not use yield, so
  the divergence is cosmetic today.
- **Historical lead (not current)**: the prior note "dry-off alert fires at day 305
  (`shouldDryOff` default `dryPeriodDays = 0`)" no longer matches source: the default is now
  `CALIBRATED_DAIRY.dryPeriodDays` (60) → 245, and `observe-alerts.ts` uses `dairyDryOffDue`.

## Not verified

Tank cooling, dump, SCC rejection, parlor capacity and the 305-day curve were read, not
executed (`not re-probed`).
