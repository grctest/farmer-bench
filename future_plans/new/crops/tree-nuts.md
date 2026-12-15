# Tree nuts (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [tree-nut-equipment.md](../equipment/tree-nut-equipment.md) (planned sibling),
[apples.md](../../similar/crops/apples.md) (perennial block patterns).

## Why Iowa

Iowa has native and planted nut trees: black walnut is widespread and valued
for timber and nuts, hazelnut grows as native beaked hazelnut and hybrid
plantings, heartnut is grown on a small scale, and Chinese chestnut types are
planted where space and site allow. Pecan reaches southern Iowa at the northern
margin of its range and is marginal here `estimate`. Small growers sell at
farmers markets, to bakeries and directly, and some plant for agroforestry,
windbreaks and wildlife as much as nuts. The register rates it P3.

Tree nuts combine a long juvenile period, a harvest that must be hulled and
dried, and a kernel value that depends on crack-out, testing agroforestry layouts.

What the benchmark cannot test today: multi-year establishment with no nut
income, mast and biennial bearing, hulling and drying, kernel yield and shell
grade, and wildlife loss.

## Fit with the current system

- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`,
  `#establishBlock`, `#harvestBlock`, `#recordBlockYield`,
  `#perennialBlockFactor`, and `tools/registry/perennial-blocks.ts`.
- Reuses storage drying (`engine/storage-logistics.ts#storageAirForDay`,
  `#consumeInventoryQuantity`), post-harvest handling
  (`engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`) and
  value-added processing (`engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch`).
- Reuses direct, specialty and certification paths:
  `engine/direct-channels.ts#directPremiumPct`, `#directCapacityRemaining`;
  `engine/specialty-contracts.ts#contractSettlementCents`;
  `engine/certifications.ts#certificationPremiumPct`.
- Genuinely new: a nut block with husk and shell, drying to safe moisture,
  crack-out and kernel grade, mast variation and wildlife loss.
- Closest analogue: an apple orchard plus a storage and grading line. Not a
  relabel: nuts are harvested in a husk, dried before storage, and valued on
  kernel yield.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: deep, well-drained loam, with walnut and pecan on better
  ground and hazelnut more tolerant. Late spring frost threatens young nuts
  `estimate`.
- Calendar: plant seedlings or grafts in spring, maintain weed strips and
  mowing, and harvest nuts in fall after they drop. First crops come in roughly
  three to five years for hazelnut and eight or more for walnut and pecan
  `estimate`.
- Nutrients and water: modest nitrogen and pH management, with mulch and weed
  control dominating early. Walnut and pecan are deep rooted; hazelnut is
  shallower. Irrigation is optional.
- Rotation, pests and disease: long-lived stands with no rotation, but replant
  pressure and root disease apply. Chestnut blight, eastern filbert blight,
  walnut husk fly and squirrels are major `estimate`. Biennial mast makes yield
  uneven.
- Harvest form: gather, hull and wash, dry to safe moisture, store, then crack
  and shell. Hazelnut can sell in shell; walnut and chestnut need processing.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: species and `nut-in-shell`/`nut-kernel` product ids in
   `catalog/schemas.ts`, plus product, equipment and chain rows tagged `estimate`.
2. Mechanics stage: a new `engine/tree-nut-enterprise.ts` with
   `plantNutBlock`, `hullNuts`, `dryNuts`, `crackNuts`, `gradeKernel` and
   `advanceTreeNutNight`, plus a persisted state record. The perennial block
   factor supplies juvenile and biennial effects; a mast-year multiplier and
   wildlife loss share are new. Drying reuses the storage air helpers so wet
   nuts cannot be stored as dry. A `manage_tree_nuts` tool covers plant, hull,
   dry, crack, grade and sell. Invariants: kernel mass never exceeds in-shell
   mass times the crack-out ceiling and no lot is priced without a grade.
3. Calibration stage: survival, years to bearing, yield per tree, mast
   variation, crack-out, drying loss and prices against Iowa references.

Existing runs stay byte-identical: no opening farm has a nut block, no default
contract references a nut product, and the state key is absent from old saves.

## Equipment and facilities

- Existing: `utility_tractor_75`, `skid_loader`, `mulcher`, drying bin.
- Needed: nut sweeper, huller and washer, forced-air dryer, cracker, sheller,
  gravity separator, kernel sorter, vacuum sealer and cold room; plus a
  processing shed and kernel storage.

Details and planned catalog rows:
[tree-nut-equipment.md](../equipment/tree-nut-equipment.md).

## Markets and buyers

- Direct sales, farmers markets, bakeries, restaurants and food processors,
  especially for fresh hazelnut, chestnut and kernels.
- Nut processors and brokers for in-shell or kernel lots, and seedlings for
  agroforestry; walnut timber is separate and must stay out of scope or be
  valued explicitly.

Grading is by size, colour, kernel soundness and moisture; wet nuts mould.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Seedling cost, years to bearing | no anchor | `estimate` | Species dependent |
| Nut yield per tree | no anchor | `estimate` | Mast year varies |
| Crack-out and kernel price | no anchor | `estimate` | Grade dependent |

A calibration pass must prove yields and crack-out inside sourced bands, a
mast cycle that creates real variance, and a discounted return over the bearing
life that is not risk-free money.

## Data requests (external sources needed)

- USDA NASS tree-nut statistics, which do not report Iowa specifically, and
  Iowa grower records for survival, bearing, yields, processing and prices.
- Chestnut and hazelnut blight pressure, wildlife loss and mast data.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Direct channels]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Tree nut enterprise" section to `lat.md/crops.md`.
Do not add it to lat.md before implementation.

## Risks and open questions

- Long juvenile periods, multi-year payback, and biennial mast, wildlife or
  blight can erase a crop.
- Kernel quality and aflatoxin risk if drying fails; thin markets may distort
  the timber decision.

1. Which species is first: hazelnut, walnut, or a shared generic nut block,
   tracked individually or as age classes?
2. Is timber excluded, and is kernel processing a line or the nut module?

## Acceptance ideas

- Adding nut rows leaves every existing opening and golden run byte-identical.
- A nut block bears no saleable nuts before its bearing age.
- Wet nuts cannot be stored as dry, and kernel output never exceeds in-shell
  mass times the crack-out ceiling.
- A mast year changes yield and the next year is weaker; wildlife loss is
  charged before harvest, not after sale.
