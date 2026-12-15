# Horseradish (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [sweet-potatoes.md](./sweet-potatoes.md) (root harvest/storage), [vegetable-enterprise.md](../../new/crops/vegetable-enterprise.md).

## Why Iowa

Tama County in east-central Iowa is the state's recognized horseradish growing and processing area. It is a small specialty enterprise, not a broad Iowa crop, but it is real Iowa farming and the register rates it P3. A Central Iowa benchmark can represent it as a contracted root crop without pretending the whole state grows it.

Horseradish is worth benchmarking because it is a deeply rooted, hand-trimmed crop with a processor-only market, a long rotation and a storage regime of its own. It exercises machinery and labour patterns that potato and sugar beet do not.

What the benchmark cannot test today: deep-root lifting, processor grading by root size, contracted root production, near-freezing root storage, and volunteer regrowth from root fragments.

## Fit with the current system

- Reuses the annual crop stand in `engine/phenology.ts` (`createCropStand`, `gddForDay`, `stageForGdd`) and the field pass in `engine/agronomy.ts` (`createAgronomySystem`).
- Reuses root-crop handling: the `root_crop` flag in `catalog/schemas.ts` (`CropDefinitionSchema`), the root handling class and `store_root_crop` in `tools/registry/storage.ts`, and the potato curing/storability shape in `engine/crop-quality.ts` (`potatoCureOutcome` is a shape, not a horseradish grade).
- Reuses the plow-obligation seam in `engine/field-history.ts` (`PLOW_OBLIGATION_HISTORY_MARKERS`, `plowObligationFromHistory`) and `engine/scheduler/carry-over.ts` (`plowObligationResumeDecision`).
- Reuses rotation memory `engine/crop-quality.ts` (`ROTATION_INTERVAL_YEARS`, `refinedRotationQualityFactor`), harvest logistics and the market path `engine/markets.ts` (`sellSpotLot`).
- Genuinely new: a `horseradish` id in `CROP_IDS`, a crop profile, sets/crowns as planting stock, a deep-lift harvest operation, a processor contract with size grades, a storage record and volunteer-root pressure.
- Closest existing analogue: potato or sugar beet for root logistics. Not a relabel: horseradish is propagated from root sets, has a deep taproot lifted by hand and machine, regrows from fragments, is trimmed by hand, and sells almost entirely on contract.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: deep, friable, well-drained loam; cool-season and hardy. Wet or compacted ground deforms roots. Exact soil limits are `estimate`.
- Calendar: plant sets in spring, grow through the season, and lift in late fall after frost risk has shaped the roots (`estimate`). Roots can be held in storage; leaving them in ground over winter is a risk decision.
- Nutrients and water: moderate to high fertility with P/K and manure; too much nitrogen favours tops over roots. Irrigation is optional.
- Rotation, pests and disease: a long rotation interval (`estimate`; root crops already use three years), soil-borne root diseases and nematodes, and volunteer roots from a previous crop. The host group needs an agronomist.
- Harvest form: deep lifting, hand trimming, crown removal and grading by root diameter. Roots are bulky and perishable once damaged.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage:
   - `catalog/schemas.ts`: append `horseradish` to `CROP_IDS` and raise `CropCatalogSchema` crop-array cardinality from 17 to 18.
   - `catalog/data/crops/horseradish.json`: a `root_crop` profile with GDD, planting and harvest windows, set rate, yield ceiling, base price and provenance (`estimate`/low until sourced).
   - `catalog/data/grain-handling.json`: a root handling row; `catalog/data/products/seed.json`: horseradish sets; a fresh-root product if processor delivery is modelled; `catalog/data/crops/README.md`: one row.
2. Mechanics stage:
   - `engine/crop-quality.ts`: `ROTATION_INTERVAL_YEARS.horseradish`, the host group, and a storability record analogous to the potato cure outcome.
   - `engine/field-history.ts`: a plow-obligation marker if the harvest disturbs the profile as potato and sugar beet do (open question).
   - `tools/registry/storage.ts`: accept the horseradish root lot in `store_root_crop`, or state why it needs its own curing path. The tool today describes a potato or sugar-beet cellar and enforces the catalog root band (4-10 C, 90-95% RH); horseradish wants near-freezing, high-humidity storage, so the band and quality path must be checked.
   - Harvest: reuse the root harvest completion path with a deep-lift requirement and a higher loss share; add a processor delivery contract if the existing specialty contract channel cannot express size grades.
3. Calibration stage: yield, harvest loss, price, storage shrink and hand labour against ISU, USDA and processor sources; a sweep confirming that a bad harvest year is expensive and the contract is not free money.

Existing runs stay byte-identical because no opening field uses horseradish, the id is appended to `CROP_IDS`, and no default contract references it.

## Equipment and facilities

- Existing: `subsoiler` and `chisel_plow_12ft` for deep tillage, `stone_picker`, tractors, `skid_loader` with forks, `grain_truck_25t` and the root storage structures.
- Needed: a horseradish lifter (the `potato_harvester_2row` and `beet_defoliator_lifter` are shape references, not the right machine), a root washer and grading line, and crates.
- Buildings: a cold root cellar and a small grading/packing shed.
- Details belong to the vegetable equipment plan rather than this crop doc.

## Markets and buyers

- Horseradish processors making prepared horseradish and sauces, usually on contract with size and quality grades.
- Fresh-market root buyers, grocery distributors and food-service suppliers.
- Direct sales are a small sideline; the processor is the market.
- Grading: root diameter, colour, firmness, freedom from rot and defects. Contract terms and delivery windows matter more than spot price.
- Perishability: whole roots store well under the right conditions; damaged roots rot quickly.

## Economics

All values are provisional (`estimate`) and none is calibrated:

| Field | Provisional value | Provenance | Note |
| --- | --- | --- | --- |
| Yield ceiling | no anchor | `estimate` | Needs ISU/processor data |
| Base price | no anchor | `estimate` | Contract price, not a spot quote |
| Planting sets | no anchor | `estimate` | Sets/crowns, not seed |
| Harvest cost | no anchor | `estimate` | Machine lift plus hand crew |
| Storage shrink | no anchor | `estimate` | Root curing and cellar losses |

Potato's high gross and high input cost are a shape analogue only, never a horseradish price. A calibration pass must prove yield and contract price inside a sourced band, bounded harvest loss, and no risk-free arbitrage between a good and a bad harvest.

## Data requests (external sources needed)

- ISU Extension specialty-crop budget or Tama County grower data.
- USDA NASS horseradish statistics, if any are published for Iowa.
- Processor contract terms: grades, price, delivery window and deductions.
- Harvest loss, storage conditions and shrink.
- Equipment cost for a lifter and grading line; hand-labour hours per acre.

Each missing number blocks a calibration claim and keeps the profile `estimate`/low.

## lat.md call-outs

Existing:

- `[[crops#Yield and harvest]]`
- `[[crops#Crop quality and rotation memory]]`
- `[[crops#Nutrients and fertilizer]]`
- `[[crop-operations#Crop operations]]`
- `[[crop-operations#Hauling and storage]]`
- `[[crop-operations#Quality grading]]`
- `[[events-markets#Markets and prices]]`
- `[[catalog#Catalog bundle]]`

When implemented, update those sections and add a horseradish note under root storage and rotation memory. Do not add it to lat.md before implementation.

## Risks and open questions

- One processor can dominate the market.
- Volunteers from root fragments can infest later crops.
- Deep harvest damages soil and equipment.
- Storage rot and contract rejection can wipe out a crop.
- Public data is scarce; calibration may be impossible without grower input.
- The equipment gap is real.

1. Is horseradish a catalog crop or part of the vegetable enterprise?
2. Does it carry the same plow obligation as potato and sugar beet?
3. Is it a one-year crop or an overwintered root?
4. Is the processor the only sale path in the first slice?

## Acceptance ideas

- Adding horseradish leaves every existing opening and golden run byte-identical.
- Catalog validation accepts exactly the new crop count.
- A horseradish lot cannot enter `store_root_crop` unless its curing record and storage band are valid, and an invalid band is refused.
- Harvest loss and hand labour are charged, so the crop cannot be a free-money printer.
- Volunteer pressure from a previous horseradish crop reaches the rotation factor.
