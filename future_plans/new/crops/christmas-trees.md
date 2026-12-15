# Christmas trees (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [christmas-tree-equipment.md](../equipment/christmas-tree-equipment.md) (planned sibling),
[apples.md](../../similar/crops/apples.md) (perennial block patterns).

## Why Iowa

Iowa has choose-and-cut Christmas tree farms, often family operations on
marginal or rolling ground, selling trees, wreaths and a family outing in the
weeks before Christmas. Conifers are planted, sheared, grown for the better
part of a decade, and cut only at saleable grade; many farms also run pre-cut
lots, wholesale sales and wreath making. The register rates it P3.

They test a capital-like perennial with a long rotation and a short selling
window, where every choice is a bet on a tree years later.

What the benchmark cannot test today: a six-to-ten-year rotation with annual
costs and no cash until harvest, grade shaped by shearing, choose-and-cut
retail with agritourism, and stump culture.

## Fit with the current system

- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`,
  `#establishBlock`, `#harvestBlock`, `#recordBlockYield`,
  `#blockWinterInjuryPctForCold`, `#perennialBlockFactor`, and
  `tools/registry/perennial-blocks.ts`.
- Reuses agritourism: `engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`,
  `#hostAgritourism`, and the `offer_agritourism` tool.
- Reuses value-added processing: `engine/value-added-processing.ts#PROCESSING_LINES`
  already publishes a `wreath` profile, with `#buildProcessingLine`,
  `#processValueAddedBatch` and `#advanceProcessingNight`.
- Genuinely new: a conifer block with per-tree grade, a shearing schedule,
  choose-and-cut inventory and ticket sales, and stump-culture regrowth.
- Closest analogue: an apple orchard block plus a wreath line. Not a relabel:
  harvest removes the whole tree, the rotation is many years, shearing decides
  grade, and much of the revenue is a farm visit.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, moderate pH, away from wet pockets and
  frost pockets. Iowa plantings commonly include Scotch, white and Austrian
  pine, Norway and Colorado blue spruce, and firs such as Fraser, balsam,
  Canaan, Douglas and concolor, with survival varying by site `estimate`.
- Calendar: plant seedlings in spring, mow and control weeds in establishment
  years, shear in summer, and harvest from late November through December. A
  rotation of six to ten years `estimate` depends on species and size.
- Nutrients and water: moderate nitrogen and pH early; weed control and mulch
  matter more than fertiliser, and establishment-year drought is a real risk.
- Rotation, pests and disease: replant after cutting or use stump culture.
  Mites, aphids, sawflies, deer, needle cast and root rots are the pressures.
- Harvest form: hand-cut, shaken, baled and netted; wreaths use cut boughs.
  Trees are graded on height, density, symmetry, colour and taper.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: conifer species and `christmas-tree`, `wreath` and
   `boughs` product ids in `catalog/schemas.ts`; product, equipment and chain
   rows tagged `estimate`.
2. Mechanics stage: a new `engine/christmas-tree-enterprise.ts` with
   `plantSeedlings`, `shearTrees`, `gradeStand`, `sellChooseAndCut`, `cutTree`
   and `advanceChristmasTreeNight`, plus a persisted state record. Grade rises
   with shearing and age and falls with disease, drought or deer damage.
   Stump culture regrows from a selected lateral at a labour cost, and
   choose-and-cut sales tie to agritourism headcount and the calendar. A
   `manage_christmas_trees` tool covers planting, shearing, cutting and retail.
   Invariants: sales never exceed standing inventory, grade counts reconcile,
   and no tree sells before its minimum age.
3. Calibration stage: survival, growth by species, shearing labour, grade
   out-turn, tree and wreath prices, and agritourism spend against Iowa
   references.

Existing runs stay byte-identical: no opening farm has a conifer block, no
default contract references a tree or wreath product, and the state key is
absent from old saves.

## Equipment and facilities

- Existing that fits: `utility_tractor_75`, `skid_loader`, `mulcher`,
  `mechanical_weeder`, trailers and a pickup.
- Needed: tree planter, mower, shears, chainsaw, stump grinder, shaker, baler,
  wreath machine and bough cooler; details in
  [christmas-tree-equipment.md](../equipment/christmas-tree-equipment.md).
## Markets and buyers

- Choose-and-cut retail customers, the main Iowa channel, often with
  agritourism add-ons.
- Pre-cut lots and garden centres for wholesale trees.
- Wreaths, swags and boughs sold at the farm, farmers markets and to florists.

Grading is by species, height, fullness and freshness. Seasonality is extreme:
almost all revenue lands in a few weeks, and a tree cut too early loses
needles before Christmas.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Seedling cost and survival | no anchor | `estimate` | Per tree, by species |
| Rotation length | six to ten years | `estimate` | Species and size |
| Retail and wholesale price | no anchor | `estimate` | Height and grade |
| Shearing labour | no anchor | `estimate` | Annual pass |

A calibration pass must prove survival, rotation length and retail price
inside sourced bands, and that the discounted return over a rotation is not
risk-free money.

## Data requests (external sources needed)

- ISU Extension forestry and Christmas-tree production guidance.
- USDA NASS nursery statistics if Iowa is reported, and ISU Extension forestry
  guidance.
- Iowa choose-and-cut records: seedlings, survival, shearing hours, prices,
  customer counts, wholesale prices, deer and drought losses, and agritourism
  spend and insurance costs.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Christmas tree enterprise" section to
`lat.md/crops.md`. Do not add it to lat.md before implementation.

## Risks and open questions

- A multi-year rotation can exceed the one-year horizon, so terminal value and
  land use must be valued explicitly.
- Drought, winter injury, deer, bad weather, market saturation, insurance and
  land opportunity cost can ruin a year.

1. Is a tree block a perennial block or a separate inventory entity, and do
   we track individual trees or a grade distribution per year class?
2. Is stump culture in the first slice, and how is a choose-and-cut visit
   priced: per tree, per head, or both?

## Acceptance ideas

- Adding conifer rows leaves every existing opening and golden run
  byte-identical.
- A tree cannot be sold before its minimum age or below its minimum grade;
  shearing raises grade at a labour cost.
- Stump culture regrows faster than replanting but costs extra labour, and
  wreath processing consumes boughs into a graded lot with a shelf life.
