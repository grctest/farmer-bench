# Nursery stock (crop)

Status: proposed, not implemented.
Priority: P2.
Group: new.
Related: [sod.md](./sod.md) (shared perennial field stock), [vegetable-enterprise.md](./vegetable-enterprise.md) (lot and grade patterns), [nursery-and-sod-equipment.md](../equipment/nursery-and-sod-equipment.md) (planned sibling).

## Why Iowa

Iowa has wholesale nurseries and landscape plant suppliers growing ornamental
trees, shrubs and perennials for garden centres, landscape contractors, cities
and homeowners, with container production in the north and field-grown stock
on heavier ground. Iowa is also a state where garden-centre retail stock is
partly grown in-state and partly brought in from elsewhere, so a Central-Iowa
benchmark should model the grower, not just the retailer.

Nursery stock is a multi-year inventory business: thousands of individual
plants of different ages, sizes and grades, overwintered and dug to order. It
is a small sector next to corn and soybeans, but it is real Iowa farming and
sits directly on top of the existing transplant and greenhouse seams, so the
register rates it P2.

What the benchmark cannot test today: a multi-year container and field-grown
inventory with per-plant grade, overwintering losses, balled-and-burlapped
harvest, and a wholesale-to-garden-centre buyer chain.

## Fit with the current system

- Reuses the protected-structure and nursery seam (`engine/protected-cultivation.ts#PROTECTED_STRUCTURES` already has a `nursery` kind; `engine/transplants.ts#raiseTransplants`, `#advanceTransplantNight`), and greenhouse climate (`engine/greenhouse-climate.ts#advanceGreenhouseNight`).
- Reuses perennial block patterns for a multi-year woody stand (`engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#establishBlock`, `#blockWinterInjuryPctForCold`, `#perennialBlockFactor`).
- Reuses infrastructure assets and structures (`engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS`, `#INFRASTRUCTURE_ASSET_KINDS`).
- Reuses post-harvest grading and cold holding (`engine/postharvest.ts#POSTHARVEST_LINES` `grader_sizer`, `#processHarvestLot`).
- Reuses direct and specialty sales (`engine/direct-channels.ts#directSalePriceCents`, `engine/specialty-contracts.ts#contractSettlementCents`).
- Genuinely new: a per-plant inventory with species, size class, grade, container or B&B root form, overwintering storage and a multi-year age; a dig-and-burlap operation; and a garden-centre/landscape-contractor buyer channel.
- Closest existing analogue: an orchard block plus transplant batches. It is not a relabel because inventory is individual plants sold in size grades over several years, not fruit harvested from a block, and most of the cost is overwintering and handling.

## Agronomy or husbandry requirements

- Ground and climate: well-drained loam for field rows, pot-in-pot or container yards on gravel, and a wind-protected overwintering area. Iowa Zone 4-5 hardiness means species selection matters `estimate`.
- Calendar: spring or fall planting in the nursery, summer growth with irrigation and weed control, fall digging and B&B, and overwintering in poly houses, pot-in-pot or field rows.
- Nutrients and water: controlled-release fertilizer for containers, drip irrigation, and weed control, which is the biggest labour cost `estimate`.
- Rotation, pests and disease: bagworms, Japanese beetles, aphids, spider mites, root rots, winter injury and deer. Rotation in field rows is slow because a plant occupies the ground for years.
- Harvest form: bare-root, balled-and-burlapped, or container; graded by height, caliper, spread, symmetry and root quality; hand-dug or machine-dug.

## Implementation proposal

1. Data-only stage: add `nursery_stock` to `catalog/schemas.ts#CROP_IDS` or a closed nursery species list; add species product rows (shade tree, conifer, flowering shrub, perennial) in the products catalogs; add structures and equipment rows to `catalog/data/equipment.json`; add buyer rows to `catalog/data/markets/markets.json`. All tagged `estimate`.
2. Mechanics stage: a persisted `NurseryInventoryState` with per-plant records (species, age, size class, grade, root form, overwintering location); operations `potUp`, `fieldDig`, `burlap`, `gradeNurseryStock`, `overwinterStock` and `sellNurseryStock`; overwintering loss reads frost and structure protection through `blockWinterInjuryPctForCold` and greenhouse climate rather than a second model. A `manage_nursery_stock` tool covers the operations with typed result codes. Invariants: plant count reconciles across grades, sales never exceed standing inventory, no plant sells below its minimum age or grade, and overwintering losses are bounded.
3. Calibration stage: growth rates by species and size class, overwintering survival, labour hours, prices and shrink against Iowa references.

Existing runs stay byte-identical because no opening farm has nursery inventory and the state key is absent from old saves.

## Equipment and facilities

- Existing that fits: `utility_tractor_75`, `skid_loader` with forks and bucket, a protected `nursery` structure, trailers and a pickup.
- Needed: pot filler and potting bench, tree spade or root ball digger, B&B burlap and twine equipment, flatbed trailers, drip irrigation, shade cloth, overwintering poly houses, and a grading/sizing line.

Details and planned catalog rows: [nursery-and-sod-equipment.md](../equipment/nursery-and-sod-equipment.md).

## Markets and buyers

- Garden centres and independent hardware stores, the main wholesale channel.
- Landscape contractors and design/build firms.
- Municipalities, parks departments and schools, often by bid.
- Farm-direct retail at the nursery, and farmers markets for perennials and herbs.

Grading is by species, height, caliper, spread, symmetry, root quality and container size. Plants are perishable in the sense that a missed watering or a hard winter kills inventory, and sales are seasonal with a spring peak.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Growth to saleable size | no anchor | `estimate` | Years, by species and size |
| Overwintering survival | no anchor | `estimate` | By species and method |
| Price by size class | no anchor | `estimate` | Wholesale and retail |
| Labour per plant | no anchor | `estimate` | Potting, weeding, digging |

A calibration pass must prove growth years, survival, prices and labour inside sourced bands and that unsold inventory carries a real holding cost.

## Data requests (external sources needed)

- ISU Extension nursery and woody-ornamental production guidance.
- USDA NASS nursery stock statistics if Iowa is reported.
- Iowa nursery records for growth rates, survival, prices, labour and shrink.
- Tree spade, B&B and potting equipment costs.
- Garden-centre and landscape-contractor buying terms.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Greenhouse climate and IPM]]`
- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Specialty post-harvest and protected cultivation]]`
- `[[marketing-channels#Direct channels]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[machinery-labor#Labor]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Nursery stock enterprise" section to `lat.md/crops.md` and note the nursery use of the greenhouse seam. Do not add it to lat.md before implementation.

## Risks and open questions

- Multi-year inventory exceeds the one-year horizon, so unsold stock must carry an explicit holding value.
- Overwintering loss, drought and disease can destroy years of growth in one season.
- Market depth is small and tied to housing and landscaping activity.
- Per-plant records could be too fine-grained for the action budget.

1. Is inventory per plant, or an aggregate count per species/size class?
2. Is field-grown B&B in the first slice, or container production first?
3. Does the existing `nursery` protected structure represent an overwintering house or a propagation house?
4. How are plants valued at the horizon end: cost, or a mark-to-market size grade?

## Acceptance ideas

- Adding nursery rows leaves every existing opening and golden run byte-identical, and the existing `nursery` protected structure keeps its current behaviour.
- Plant counts reconcile across grades, and a sale never exceeds standing inventory.
- A hard winter reduces inventory through overwintering loss, and a protected structure reduces it.
- No plant sells below its minimum age or grade, and unsold inventory posts a holding cost.
- Digging a field plant converts a field row into a B&B plant with the right grade.
