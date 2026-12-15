# Hardy small fruits (crop)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [raspberries.md](./raspberries.md), [blueberries.md](./blueberries.md), [elderberries.md](./elderberries.md), [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Why Iowa

Central Iowa has cold winters, humid summers and late-spring frosts that make tree fruit risky. A group of shrub, vine and container-grown fruits is more dependable at small scale and is already grown here: serviceberry is a native shrub, nanking cherry and sea buckthorn are common shelterbelt plants, hardy kiwi is grown by Iowa gardeners and a few market farms, and figs are grown in pots or high tunnels. Every species is a small or medium plant, not a 20-plus-year tree: it bears early, can be pruned hard or replaced, and fits a block that a 365-day run can actually manage.

This is an umbrella document on purpose. Each species alone would produce a near-identical file: one `PERENNIAL_PROFILES` row, one frost-hardiness entry, a training system, a hand harvest, a direct price and a provisional register entry. One document with a species table keeps those shared decisions in one place and isolates the real differences (dioecy and thorns, container overwintering, vine versus shrub).

What the benchmark cannot test today: a perennial block that is a shrub row or a vine, a plant overwintered in a pot or tunnel, and a block whose fruit is more often processed (juice, jam, dried) than sold fresh.

## Fit with the current system

- Reuses: the block system in `engine/perennial-blocks.ts` (`PERENNIAL_PROFILES`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `removeBlock`, `recordBlockYield`, `perennialBlockFactor`, `perennialBlockView`, `perennialBlockAlerts`, `sellPerennialFruitLot`, `disposePerennialFruitLot`) and the `*_perennial_*` tool family, exactly as apple, grape, peach, cherry and strawberry already do.
- Reuses: the frost seam, `FROST_CROP_HARDINESS_C` in `engine/weather.ts` plus `FROST_HARDINESS_PROVISIONAL_CROP_IDS` in `engine/water-rights.ts`, `blockWinterInjuryPctForCold` and `frostHarvestGateForField`.
- Reuses: `engine/greenhouse-climate.ts` (`enableGreenhouseClimate`, `setGreenhouseClimate`, `advanceGreenhouseNight`) for the tunnel-grown fig, and the cooler pattern in `engine/infrastructure-assets.ts` for postharvest.
- Reuses: `AGRITOURISM_OFFERINGS.u_pick` and `offer_agritourism` (`engine/diversified-enterprises.ts`), `directSalePriceCents`, `directCapacityRemaining` and `directLabourCostCents` (`engine/direct-channels.ts`), and `PROCESSING_LINES`/`processValueAddedBatch` (`engine/value-added-processing.ts`) for jam and juice.
- Reuses: `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER` for every yield and price anchor.
- Genuinely new: five profile rows, a `shrub_row` and `vine_arbor` training system, a `potted` overwintering flag for fig, a female-only planting rule for sea buckthorn, thorn handling, and a juice/jam input alias.
- Closest existing analogue: strawberry as a short-cycle hand-picked block, and elderberry as a shrub. Not a relabel: these are woody shrubs and vines with multi-year trunks and canes, different pruning, and in the fig's case a container that moves indoors.

## Agronomy or husbandry requirements

Crops:

| Species | Form | Iowa posture | Main use | Block notes |
| --- | --- | --- | --- | --- |
| Hardy kiwi (*Actinidia arguta*, *A. kolomikta*) | Vigorous vine | Marginal; needs shelter and a strong trellis | Fresh fruit | Male pollinizer, heavy pruning, late-frost risk |
| Fig (*Ficus carica*) | Potted shrub or tunnel plant | Not field-hardy; overwintered indoors or in a tunnel | Fresh fruit, plant sales | Container, dormancy, tunnel climate |
| Serviceberry (*Amelanchier* spp.) | Native shrub or small tree | Reliable; native | Fresh, jam, U-pick | Birds compete, early bloom frost |
| Sea buckthorn (*Hippophae rhamnoides*) | Thorny shrub | Very hardy; tolerates poor soil | Juice, oil | Dioecious; female plants only for fruit |
| Nanking cherry (*Prunus tomentosa*) | Shrub | Hardy shelterbelt plant | Fresh, jam | Early bloom, birds, short shelf life |

- Ground and climate: most accept ordinary loam with good drainage; sea buckthorn tolerates sand and dryness, serviceberry and nanking cherry tolerate a range, kiwi wants shelter and moisture, and fig wants a warm sheltered site or a tunnel. Chill hours, hardiness and bloom dates stay provisional until Iowa trial data arrives.
- Calendar: dormant-season planting, spring bloom, summer harvest (serviceberry and nanking cherry early, kiwi and fig late), dormant pruning, and for fig a move-in before hard frost and a move-out after frost.
- Nutrients and water: modest nitrogen and potassium; avoid excess nitrogen on shrubs; irrigation during fruit swell; figs need careful watering in containers.
- Rotation, pests and disease: birds and deer are the main vertebrate pests; spotted wing drosophila for soft fruit; trunk and cane borers; fig rust and container root problems; sea buckthorn suckers spread and its thorns punish careless harvest.
- Pollination: kiwi needs a male vine and sea buckthorn needs a male near female plants; the rest set adequately in a block.
- Harvest form: repeated hand picks into shallow containers with rapid cooling; juice and jam for sea buckthorn and serviceberry.

Varieties: Iowa trial data is a data request; no variety list is hard-coded before it exists.

## Implementation proposal

1. Data-only stage: add five rows to `PERENNIAL_PROFILES` with provisional values; add frost-hardiness entries and provisional ids in `engine/water-rights.ts`; add `shrub_row` and `vine_arbor` to `TRAINING_SYSTEMS` and `TRAINING_SYSTEM_FACTORS`; register every yield and price constant in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`. No engine change.
2. Mechanics stage: a `potted` block flag with a move-in and move-out window for fig; a female-only planting rule and a thorn labour bump for sea buckthorn; `juice` and `jam` input aliases in `PROCESSING_LINES`; a kiwi male-pollinizer requirement in `perennialBlockFactor`; tunnel climate wiring for the fig block.
3. Calibration stage: yield, price, establishment cost, prune cost and labour bands against Iowa grower and ISU Extension data.

Existing runs stay byte-identical because no opening field carries any of these blocks and every new constant sits behind an absent profile.

## Equipment and facilities

Hand pruners and loppers, posts and trellis wire for kiwi, bird netting, harvest lugs and shallow trays, a forced-air or walk-in cooler, pots and a dolly for fig, a tunnel structure, a juicer or steam juicer and a jam kettle. Details and planned catalog rows: [orchard-and-berry-equipment.md](../equipment/orchard-and-berry-equipment.md).

## Markets and buyers

- U-pick customers, farm stands and farmers markets.
- CSAs, restaurants and food hubs when volume and cooling allow.
- Nursery and garden-centre plant sales for fig (a product in its own right).
- On-farm juice, jam and dried fruit; sea buckthorn oil is a specialized cosmetic and health-food buyer.
- Serviceberry is a native-plant selling point for conservation-minded buyers.

Perishability: soft fruit has a short shelf life; sea buckthorn and serviceberry process well, kiwi and fig are fragile, and nanking cherry must be cooled fast.

## Economics

Provisional only (`estimate`): chill hours, years to bearing (kiwi and shrubs 2-4, fig faster in a tunnel), establishment cost per acre, annual prune and harvest labour, yield per acre and price per pound. These are plan-supplied anchors and must carry the same provisional disclosure as the strawberry profile. Success means each block can repay establishment inside the horizon only when it is well managed and well sold, and a frost or bird year is a real loss. No figure here is calibrated.

## Data requests (external sources needed)

- ISU Extension fruit-variety trial data for hardy kiwi, serviceberry, sea buckthorn, nanking cherry and figs in containers.
- USDA NASS Iowa acreage and value where published; USDA AMS or farmers-market price checks otherwise.
- Chill-hour, hardiness and bloom-date data for the cultivars that actually perform in Central Iowa.
- Tunnel and container overwintering costs (heat, structure, pots, media).
- Picker productivity, cooling cost, U-pick pricing and processing yields from Iowa growers.

Each missing number blocks calibration; until it arrives the profiles are provisional.

## lat.md call-outs

Existing:

- `[[crops#Orchard and perennial husbandry]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[land-water#Irrigation hazards and frost]]`
- `[[marketing-channels#Direct channels]]`
- `[[enterprise-economics#Ancillary income]]`
- `[[crop-operations#Value-added processing]]`
- `[[catalog#Catalog bundle]]`

When implemented, add these species to the published profile list in the orchard section and note the potted and tunnel modes. Do not add it to lat.md before implementation.

## Risks and open questions

- Winter injury, early bloom frost and birds can erase a year's crop.
- Fig is only viable as a container or tunnel crop; treating it as a field tree would be wrong.
- Sea buckthorn thorns and suckering can become a maintenance grind.
- Five profiles in one doc may hide species-specific pests if calibration data is thin.
- Thin Iowa price data may make every block look profitable.

1. Do we need all five species, or should fig move to the protected-cultivation backlog and kiwi to the vine backlog?
2. Is `potted` a block flag, a housing kind, or a separate structure asset?
3. Should sea buckthorn require a male plant row, or just assume one nearby?
4. Is the umbrella keyed by species id or by a shared `small_fruit` class with variant rows?

## Acceptance ideas

- Adding the five profiles leaves every existing opening and golden run byte-identical.
- A fig block cannot overwinter outdoors in a hard-frost year without the tunnel or pot path.
- A sea buckthorn block with no male plant sets little fruit.
- Kiwi cannot harvest before its bearing age and loses to a late frost through the existing frost gate.
- Every harvested lot from these blocks carries the provisional stamp and reconciles to the register entry.
