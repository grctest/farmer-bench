# Asparagus (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [vegetable enterprise](./vegetable-enterprise.md), [rhubarb.md](./rhubarb.md), [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Asparagus is a hardy perennial vegetable grown on Iowa diversified farms, U-pick patches and farm stands, and it is a familiar garden crop across the state. A well-managed bed produces for many years, so it fits the perennial half of a Central-Iowa farm rather than the annual vegetable rotation. The register includes it because perennial vegetable ground is real on Iowa farms and it exercises a different economic shape: years of cost before the first harvest, then a short spring window that cannot be deferred.

What the benchmark cannot test today: a crop that is planted once and harvested for a decade, an establishment period with no income, and a daily spring harvest whose window closes whether or not the agent has labor. The orchard block model has perennial state and bearing ages, but no spears, no establishment-year gate and no short hand-harvest window.

## Fit with the current system

- Shared lot, grade, cold-chain and buyer mechanics are owned by [vegetable-enterprise.md](./vegetable-enterprise.md); this document covers asparagus-specific agronomy, establishment, windows, yields and markets.
- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `establishBlock`, `recordBlockYield`, `recordBlockSkippedYear`, `perennialBlockFactor`, `perennialBlockAlerts`, `perennialBlockView` and `PERENNIAL_RUN_HORIZON_YEARS`.
- Reuses the annual crop stand only for the fern phase (`engine/agronomy.ts`, `engine/phenology.ts`) so the bed can grow and senesce between harvests.
- Reuses hand-labor accounting (`engine/labor.ts`, `engine/labor-system.ts`) and the owner-hour cap that perennial care already shares.
- Reuses direct channels `direct_csa` and `direct_local` (`catalog/data/markets/markets.json`) and the cooler lines in `engine/postharvest.ts#POSTHARVEST_LINES`.
- Genuinely new: a perennial vegetable block kind, an establishment-year counter with a no-harvest gate, a spring spear window with daily cuts, and a stand life much longer than the four-year block yield history.
- Closest existing analogue: strawberry in `PERENNIAL_PROFILES` as a short-lived, hand-harvested perennial. It is not a relabel because asparagus is a vegetable spear cut daily for weeks, has a multi-year establishment period, and is managed by fern growth rather than fruit thinning.

## Agronomy or husbandry requirements

- Ground and climate: deep, well-drained loam; pH around 6.5-7.5 (`estimate`); full sun; winter-hardy in Central Iowa. A bed is a multi-decade commitment on a dedicated field.
- Calendar: plant crowns in spring; no harvest in year one, a light harvest in year two at most, full harvest from year three (`estimate`). The spear window runs roughly April to early June and closes hard so the fern can rebuild; fern grows all summer and dies back at frost.
- Nutrients and water: compost and moderate N/P/K after harvest; the fern phase is the storage-building phase, so water and weed control then matter more than during harvest.
- Rotation, pests and disease: asparagus beetle, rust, crown rot and Fusarium; the bed is not rotated on a normal schedule, so a failed bed is a real capital loss. Weed pressure is the main long-run threat.
- Harvest form: hand cut or snap spears daily, grade by diameter and straightness, cool quickly; the harvest is labor-bound, not machine-bound.
- Varieties: all-male hybrid crowns versus older open-pollinated types, with different yield and longevity.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: add a perennial vegetable profile for asparagus, a catalog row for crowns and a handling entry. Extend the perennial profile table in `engine/perennial-blocks.ts` with an asparagus row and a `PerennialCropId` member, or add a parallel `PERENNIAL_VEGETABLE_PROFILES` table if the fruit block state is too fruit-specific. No opening state change.
2. Mechanics stage: establishment-year gating (no harvest before the bearing age), a spring spear window with daily-cut limits, a fern phase that feeds the next year's yield, and a stand-life counter longer than the current four-year block history. Reuse `perennialBlockFactor` for care effects and `perennialBlockView` for the horizon warning.
3. Calibration stage: establishment cost, year-three yield, price and labor bands; golden scenarios for an over-harvested year two, a neglected fern phase and a bed that pays back inside or beyond the run horizon.

Existing runs stay byte-identical when the feature is absent: no opening farm has an asparagus block and no default profile references it.

## Equipment and facilities

- Crown planter or trenching equipment, mower, harvest knives, crates, cooler and a market trailer.
- Existing: `hydro_cooler` (`engine/postharvest.ts`) and the perennial block structure pattern in `engine/perennial-blocks.ts#blockStructureId`.
- Planned catalog rows and capacities: [vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

- Direct: farmers markets, CSA shares, restaurants and farm stands.
- Wholesale: food hub and grocery produce buyers; U-pick and agritourism for a spring crop.
- Grading and perishability: spear diameter and freshness matter; asparagus loses sugar quickly after cutting, so cooling and fast sale are essential. The market is spring-concentrated, which caps how much a single farm can sell.

## Economics

Provisional only (`estimate`): crowns per acre, establishment cost, year-three yield, price per pound, hand-harvest hours and pack-out. No number is calibrated. A calibration pass must show that the discounted multi-year return can beat an annual vegetable rotation on the same ground, or that the benchmark honestly reports that it cannot within the scored horizon.

## Data requests (external sources needed)

- ISU Extension asparagus production publication and enterprise budget.
- USDA NASS Iowa asparagus acreage and value where reported.
- USDA AMS asparagus price series for the Iowa region.
- Establishment-year yields, bed life, harvest labor hours, and crown cost.
- Variety performance and U-pick price behavior.

Each missing number blocks a calibration claim: without them the doc stays a proposal with `estimate` anchors.

## lat.md call-outs

Existing: `[[crops#Orchard and perennial husbandry]]`, `[[crops#Crop development]]`, `[[crops#Yield and harvest]]`, `[[crop-operations#Quality grading]]`, `[[marketing-channels#Direct channels]]`, `[[machinery-labor#Labor]]`, `[[enterprise-economics#Diversified enterprises]]`, `[[catalog#Catalog bundle]]`.

When implemented, add a "Perennial vegetables" subsection to `lat.md/crops.md` under perennial husbandry. Do not add proposal sections to lat.md before implementation.

## Risks and open questions

- A multi-year payback can exceed the scored run horizon, making the crop look free or pointless depending on how NAV is counted.
- Over-harvesting in an early year damages the bed permanently; the rule must be enforced, not advisory.
- Hand harvest is daily for weeks and can crowd the action budget; a failed bed is a long-lived capital loss.

1. Is asparagus a new perennial block kind or a row in `PERENNIAL_PROFILES`?
2. How is the establishment-year gate represented: age, yield history or a separate state field?
3. Does the fern phase need its own agronomy stand, or just a block health value?
4. How should the benchmark treat returns beyond the run horizon?

## Acceptance ideas

- A year-one asparagus block refuses harvest, and a year-three block does not.
- Over-harvesting reduces the next year's yield through the block factor, and a neglected fern phase raises disease pressure.
- Every existing golden run is byte-identical with no asparagus block active.
