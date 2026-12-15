# Hemp (crop)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [hops-and-hemp-equipment.md](../equipment/hops-and-hemp-equipment.md) (planned sibling),
[cereal-rye.md](../../similar/crops/cereal-rye.md) (annual stand patterns).

## Why Iowa

Iowa has licensed hemp growers producing grain, fiber and floral hemp under a
state licensing and testing program run by the Iowa Department of Agriculture
and Land Stewardship. Acreage is small and has moved with the markets,
especially floral. Grain hemp sells for food, oil and birdseed, fiber hemp for
stalk products, and floral hemp for flowers under stricter testing. The
register rates it P3.

Hemp is worth benchmarking because it is an annual crop wrapped in compliance:
a license, reported acreage, approved seed or varieties, and THC testing decide
whether the crop may be harvested and sold at all. It also has a real
dual-harvest decision between seed and fiber.

What the benchmark cannot test today: a license-and-test gate, a crop that can
be destroyed for failing a test, and fiber retting and decortication.

## Fit with the current system

- Reuses the annual crop stand (`engine/phenology.ts#createCropStand`,
  `engine/crop-completion.ts#applyCropWorkOrderCompletion`) and harvest
  settlement (`engine/harvest.ts#harvestGrade`, `engine/yield.ts#yieldPotential`).
- Reuses compliance records: `engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`,
  `engine/compliance.ts#sweepComplianceFilings`, and certification lifecycle
  in `engine/certifications.ts#createCertificationApplication`,
  `#certificationStatus`, `#resolveCertificationSale`.
- Reuses value-added processing (`engine/value-added-processing.ts#PROCESSING_LINES`,
  `#buildProcessingLine`, `#processValueAddedBatch`) and specialty contracts
  (`engine/specialty-contracts.ts#contractSettlementCents`,
  `#identityPreservedSettlementCents`).
- Genuinely new: a license and sample-test state, a THC result that can block
  or destroy a lot, separate grain, fiber and floral paths, retting and
  decortication, and a dual-harvest decision.
- Closest analogue: flax. Not a relabel: licensing and testing gate the
  harvest, and fiber needs retting and a decorticator.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: well-drained loam, pH mildly acid to neutral, planted
  after frost; floral hemp may use plastic `estimate`.
- Calendar: plant late spring; harvest grain in late summer or early fall,
  fiber earlier for stalk quality, and floral at flower maturity `estimate`.
- Nutrients and water: moderate nitrogen; excess favours stalk and leaf over
  fiber quality and can delay maturity. Water demand is moderate.
- Rotation, pests and disease: keep a multi-year rotation and control
  volunteers. Corn earworm, mites, Botrytis and powdery mildew are common
  `estimate`. Few crop-protection products are labelled, so mechanical and
  cultural control dominates.
- Harvest form: combine for grain, swath and bale for fiber, hand or machine
  for floral. Fiber needs retting and decortication; grain needs drying and
  cleaning.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: hemp ids (or one id with a type field) in
   `catalog/schemas.ts`; a profile in `catalog/data/crops/`; licensed seed,
   grain, fiber and floral rows plus equipment rows, all tagged `estimate`.
2. Mechanics stage: `engine/hemp-compliance.ts` holds the license, acreage
   report, sample and THC result; a failed test blocks harvest and posts
   destruction. Harvest branches for grain, fiber and floral live in
   `engine/hemp-enterprise.ts` or `engine/crop-completion.ts`, and retting and
   decortication are a processing line. A `manage_hemp` tool covers license,
   report, sample, harvest type and ret. Invariants: no harvest without a
   passed test, no fiber without a retting record, and no floral lot outside a
   licensed channel.
3. Calibration stage: yields, test failure, retting loss and prices.

Existing runs stay byte-identical: no opening farm plants hemp, no default
contract references a hemp product, and the compliance record is absent from
old saves.

## Equipment and facilities

- Existing: `planter_8row`, `combine_class7`, `row_crop_tractor_150`,
  `baler_hay_equipment`, `grain_truck_25t` and a grain dryer.
- Needed: hemp header, swather, baler, dryer, seed cleaner, decorticator and
  fiber baler; plus a drying bin, fiber barn and locked sample area.

Details and planned catalog rows:
[hops-and-hemp-equipment.md](../equipment/hops-and-hemp-equipment.md).

## Markets and buyers

- Grain buyers for food, oil and birdseed, through cleaners and distributors.
- Fiber processors for insulation, hempcrete, bedding and textiles, few and
  often distant.
- Floral processors and extractors under license, and seed buyers subject to
  variety rules.

Grading is by test result, moisture, cleanliness and fiber quality.
Perishability is moderate for grain, high for floral, and low for dry fiber.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| License, testing, seed | no anchor | `estimate` | Annual, per sample, per acre |
| Retting and decortication | no anchor | `estimate` | Per tonne |
| Grain and fiber price | no anchor | `estimate` | Processor dependent |

A calibration pass must prove yields and prices inside sourced bands, a real
test-failure loss, and a fiber margin that pays for retting and transport.

## Data requests (external sources needed)

- Iowa Department of Agriculture and Land Stewardship licensing and testing
  program data.
- USDA NASS hemp survey and price data for Iowa, if published, plus ISU
  Extension guidance and processor contracts for grain, fiber and floral.
- Retting and decortication costs, test failure rates and destruction costs.

Each missing number blocks a calibration claim and keeps the profile
`estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[compliance-trade#Compliance filings]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Hemp enterprise" section to `lat.md/crops.md`. Do not
add it to lat.md before implementation.

## Risks and open questions

- A failed THC test can destroy the crop, and markets and rules are unstable.

1. Is hemp one crop id with a type field or three crop ids?
2. Does a failed test destroy the whole field or only sampled lots?
3. Is the floral pathway in scope, or grain and fiber only?
4. Is retting on-farm or at a processor, and is dual harvest two passes or
   one choice?

## Acceptance ideas

- Adding hemp rows leaves every existing opening and golden run byte-identical.
- No hemp harvest is permitted without a passed test record.
- A failed test posts destruction and no saleable lot, and fiber cannot sell
  without a retting record.
- Grain and fiber harvests compete for the same stand, so a dual harvest
  reduces one yield.
- A license expiry blocks planting and sale.
