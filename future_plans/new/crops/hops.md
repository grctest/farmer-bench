# Hops (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [hops-and-hemp-equipment.md](../equipment/hops-and-hemp-equipment.md) (planned sibling),
[grapes.md](../../similar/crops/grapes.md) (perennial trellis patterns).

## Why Iowa

Iowa has small commercial hop yards and hobby-scale growers supplying craft
breweries, homebrew shops and farmers markets. Hops are a perennial vine grown
on a trellis, and Iowa's humid summers make disease pressure, especially downy
mildew, the central constraint. The sector is small next to the Pacific
Northwest but it is real Iowa farming, and the register rates it P3.

Hops test a perennial industrial input with a narrow harvest window, mandatory
drying, and a brewery-enforced quality spec.

What the benchmark cannot test today: trellis establishment, bine training,
cone maturity, kiln drying, pelletising, alpha-acid grading and brewery
contracts.

## Fit with the current system

- Reuses the perennial block seam: `engine/perennial-blocks.ts#PERENNIAL_PROFILES`,
  `#establishBlock`, `#harvestBlock`, `#recordBlockYield`,
  `#perennialBlockFactor`, and `tools/registry/perennial-blocks.ts`.
- Reuses post-harvest drying and storage:
  `engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`;
  `engine/storage-logistics.ts#storageAirForDay`, `#consumeInventoryQuantity`.
- Reuses value-added processing: `engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch`, `#advanceProcessingNight`.
- Reuses specialty contracting and identity preservation:
  `engine/specialty-contracts.ts#contractSettlementCents`, `#ipPremiumCents`,
  `#offTypeToleranceMet`; certification premiums via
  `engine/certifications.ts#certificationPremiumPct`.
- Genuinely new: a hop yard with trellis, bines, cone maturity, kiln moisture,
  pelletising and an alpha-acid grade.
- Closest analogue: a grape vineyard block. Not a relabel: hops grow on a tall
  trellis, are harvested as cones, must be dried and pelletised, and sell on a
  brewing specification.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, pH near neutral, full sun and good air
  movement. Trellis height is several metres `estimate`, and Iowa wind and
  humidity shape site choice.
- Calendar: plant rhizomes in spring, train bines, and harvest in late summer.
  Year one has little or no crop, year two is light, and full production comes
  in year three or later `estimate`.
- Nutrients and water: high nitrogen and water demand with drip irrigation
  `estimate`; excess nitrogen can favour foliage over cones.
- Rotation, pests and disease: a perennial stand, with replant disease at
  renewal. Downy mildew, powdery mildew, hop aphid, spider mite and Japanese
  beetle are the pressures `estimate`; downy mildew is the key constraint.
- Harvest form: cut bines, pick cones, kiln dry, cool, bale or pelletise, and
  test alpha acids. Delays cost quality.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: hop variety register and `hop-cones`/`hop-pellets` product
   ids in `catalog/schemas.ts`; rhizome, cone and pellet rows in the products
   catalog; trellis, bine cutter, picker, kiln, pellet mill and sealer rows in
   `catalog/data/equipment.json`; a cone-to-pellet chain, all tagged `estimate`.
2. Mechanics stage: a new `engine/hops-enterprise.ts` with `plantHopYard`,
   `trainBines`, `harvestCones`, `dryHops`, `pelletizeHops`, `gradeHops` and
   `advanceHopNight`, plus a persisted state record. The perennial factor
   supplies juvenile years and winter injury; downy mildew reads humidity and
   canopy density through the greenhouse disease shape. Kiln moisture and
   storage temperature drive quality decay, so a late or wet harvest cannot
   sell as premium. A `manage_hops` tool covers plant, train, harvest, dry,
   pelletise and sell. Invariants: dry cone mass never exceeds wet mass, pellet
   mass never exceeds dry cone mass, and no lot sells without a grade.
3. Calibration stage: establishment, cone yield, drying ratio, alpha-acid
   distribution and prices against Iowa and Midwest references.

Existing runs stay byte-identical: no opening farm has a hop yard, no default
contract references hops, and the state key is absent from old saves.

## Equipment and facilities

- Existing: `utility_tractor_75`, `skid_loader`, `sprayer_pull_60ft`, cooler.
- Needed: trellis posts and wire, rhizome planter, bine cutter, cone picker,
  kiln, pellet mill, vacuum sealer, moisture meter and alpha-acid testing; plus
  a kiln shed, pelletising room, cold storage and irrigated trellis yard.

Details and planned catalog rows:
[hops-and-hemp-equipment.md](../equipment/hops-and-hemp-equipment.md).

## Markets and buyers

- Craft breweries in Iowa and neighbouring states, often on annual contracts
  by variety, alpha acid and delivery window.
- Homebrew shops and small brewers for whole-cone or pellet sales, and hop
  brokers for surplus at commodity terms.

Grading is by variety, moisture, aroma, alpha acid and pest damage. Cones
oxidise and lose aroma, so cold storage and prompt drying are required.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Rhizome, trellis, cone yield | no anchor | `estimate` | Per acre |
| Drying ratio and pellet price | no anchor | `estimate` | Contract dependent |
| Labour | no anchor | `estimate` | Training and harvest |

A calibration pass must prove cone yield, drying ratio and price inside
sourced bands, a real mildew loss, and a trellis payback that is not risk-free.

## Data requests (external sources needed)

- ISU Extension hops guidance and Midwest hop trials.
- USDA NASS hops data (Pacific Northwest only, not Iowa) and Iowa brewery
  contract terms: variety, alpha acid, volume and price.
- Kiln, pellet mill and trellis costs, downy mildew loss, alpha-acid lab costs
  and cold-storage life.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crop-operations#Value-added processing]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Hop enterprise" section to `lat.md/crops.md`. Do not
add it to lat.md before implementation.

## Risks and open questions

- Downy mildew can defoliate a yard; trellis capital is large relative to early
  yields; the Iowa brewery market is small; and harvest labour is concentrated.

1. Is a hop yard a perennial block or its own trellis entity, and are hops
   sold as cones, pellets, or both first?
2. Is alpha acid a grade attribute or a lab result, and do contracts specify
   variety only or variety plus alpha range?

## Acceptance ideas

- Adding hop rows leaves every existing opening and golden run byte-identical,
  and a yard cannot be harvested in its establishment year.
- Wet cones cannot be sold as dry, and a late harvest loses grade.
- Mildew pressure lowers yield and quality, and pellet mass reconciles to dry
  cone mass.
- A contract lot that misses alpha or moisture is downgraded, not paid at the
  premium.
