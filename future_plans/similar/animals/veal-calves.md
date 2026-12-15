# Veal calves (animal)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [corn-silage.md](../crops/corn-silage.md), [grass-hay.md](../crops/grass-hay.md), [dairy-goats.md](../../new/animals/dairy-goats.md).

## Why Iowa

Iowa is a dairy state in the northeast Driftless region and one of the largest cattle-feeding states, so the calf supply and the feed are both here. The honest framing is that dairy-beef, not veal, is the more relevant Iowa model: most dairy bull calves and beef-on-dairy cross calves are raised as beef, while veal is a small specialty sector fed by dairy bull calves and sold through calf auctions and a few packers. A Central-Iowa benchmark should model the calf-rearing decision either way, because the fork between veal, dairy-beef and a few days-old bob-veal sale is the real economic choice on an Iowa dairy.

What the benchmark cannot test today: rearing a pre-weaned calf, a young-stock auction, a veal carcass, or a dairy-beef cross calf that enters the feedlot instead of a veal chain.

## Fit with the current system

- Reuses: the dairy calf and cow paths in `engine/dairy-operations.ts` (`dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `shouldDryOff`, `dairyTankTick`), the herd state, health, welfare, housing, withdrawal and mortality settlement in `engine/livestock.ts`, `engine/livestock-tick.ts`, `engine/housing.ts` and `engine/livestock-constants.ts`, the breeding and timed-AI seams in `engine/livestock-breeding.ts` and `engine/advanced-reproduction.ts`, and the ration table in `engine/livestock-nutrition.ts`.
- Reuses: auction and processor settlement in `engine/livestock-processing.ts` (`AUCTION_BID_SPREAD_FRACTION`, `auctionFeeSchedule`, `processorDailyCapacity`, `processorDeliveryAcceptance`, `cullSettlementCents`), described in `[[livestock-systems#Movement, processing, and reportables]]`.
- Reuses: the feedlot herd for the dairy-beef destination and the manure facilities in `catalog/data/animals/animals.json`.
- Genuinely new: a `veal_calf` (or `dairy_beef_calf`) id in `ANIMAL_IDS`, calf housing (hutch or group pen), a milk-replacer feed product, a veal product, a young-stock auction path and a dairy-beef cross flag that routes a calf to the feedlot instead.
- Closest existing analogue: the dairy cow herd for the calf source and the broiler for the short grow-out. Not a relabel: a pre-weaned hand-fed calf, a 16-24 week cycle, a veal carcass grade and welfare rules are different from both.

## Agronomy or husbandry requirements

Animals:

- Housing and space: individual hutches or group pens with dry bedding, ventilation and shelter for Iowa winters; hutches make disease control easier but are labour-heavy, while group housing is better for welfare and harder for individual feeding.
- Feed and water: colostrum in the first hours, milk replacer, calf starter grain, hay for grain-fed veal, and fresh water. Milk-fed veal is a high-labor, high-feed-cost system.
- Breeding: calves come from the dairy herd; beef sire selection on dairy cows produces dairy-beef calves, and sexed semen shifts the sex ratio. Calving and colostrum management decide the calf's value.
- Health and husbandry: scours, pneumonia, navel infection, Johne's and BVD are the main risks; vaccination, disbudding and castration for steers; mortality is a real cost.
- Labour: twice-daily feeding, hutch cleaning, bedding, weaning and loading.
- Manure and bedding: calf manure and soiled bedding, composted and spread.

## Implementation proposal

1. Data-only stage:
   - `catalog/schemas.ts`: add `veal_calf` to `ANIMAL_IDS`.
   - `catalog/data/animals/animals.json`: a calf row (hutch housing, milk replacer and starter, veal, dairy-beef calf, manure) plus a calf-hutch manure row.
   - `catalog/data/products/livestock.json`: `veal`, `bob-veal`, `dairy-beef-calf`; `catalog/data/products/feed.json`: `milk-replacer` and `calf-starter`.
   - `catalog/data/chains/chains.json`: a `dairy-calf-rearing` chain (calve, colostrum, feed, wean, sell); `catalog/data/genetics/genetics.json`: dairy and beef sire rows.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.veal_calf`, mirrored in `tools/livestock/registry-livestock-sales.ts`.
   - `engine/housing.ts`: a `hutch` housing kind alongside `brooder` and `pen`.
   - `engine/livestock-growth.ts`: a calf growth curve with colostrum, pre-weaning, weaning and market-weight phases.
   - `engine/livestock-processing.ts`: a young-stock auction path and a veal processing line; a dairy-beef flag that sends the calf to the feedlot instead of veal.
3. Calibration stage: birth weight, weaning weight, gain, mortality, milk replacer per calf, and veal and dairy-beef prices against Iowa sources.

Existing runs stay byte-identical because no opening herd uses the species and no default references the new rows.

## Equipment and facilities

- Calf hutches or group pens, buckets and bottles, a milk-replacer mixer or pasteurizer, a scale, a trailer, and a chute for handling.
- No dedicated cattle-calf equipment document exists yet; the existing machinery catalog covers the trailer and chute basics, and a hutch and feeding family would be new.

## Markets and buyers

- Calf auctions for bob veal, bull calves and dairy-beef calves.
- Specialty veal packers and processors, which are few and distant.
- Direct freezer trade, farmers markets and restaurants for rose veal.
- Beef feedlots and beef processors for dairy-beef calves, which is the larger Iowa outlet.
- Grading: live weight, condition and health at auction; carcass weight and colour for veal; dairy-beef calves are graded like beef cattle later.

## Economics

Provisional only (`estimate`): bull-calf purchase value, milk replacer and starter cost, mortality, market weight, veal price per pound, and the dairy-beef calf premium. Bull calves have historically been a low or negative-value byproduct, and the dairy-beef route often earns more than veal; calibration must prove which enterprise the model rewards and that neither is a risk-free arbitrage. No figure here is calibrated.

## Data requests (external sources needed)

- USDA NASS Iowa dairy and cattle inventories, calf crops and veal production.
- USDA AMS veal and calf auction price reports; dairy-beef calf premiums.
- ISU Extension dairy-beef and veal budgets, and Iowa processor contract terms.
- Milk replacer and starter prices and feeding rates.
- Veal welfare standards and housing rules, and USDA FSIS veal grading terms.
- Iowa dairy bull-calf disposition data, which decides whether veal or dairy-beef is the default.

Each missing number blocks a calibration claim; without them this stays a proposal with provisional anchors.

## lat.md call-outs

Existing:

- `[[livestock#Dairy and processing]]`
- `[[livestock#Herds]]`
- `[[livestock-systems#Weaning and young-stock sale]]`
- `[[livestock-systems#Movement, processing, and reportables]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Disease and health]]`
- `[[livestock-systems#Nutrition and growth]]`
- `[[events-markets#Markets and prices]]`
- `[[community-welfare#Animal care]]`
- `[[catalog#Catalog bundle]]`

When implemented, update the dairy section and the young-stock sale note. Do not add it to lat.md before implementation.

## Risks and open questions

- Veal welfare is contentious: individual housing, anaemia in milk-fed veal and disbudding all need careful modelling.
- The veal market is thin and concentrated, while dairy-beef is the larger and more relevant Iowa outlet.
- Calf mortality can erase a season's margin.
- Disease (Johne's, BVD) can enter with purchased calves.
- Data on Iowa calf disposition is scarce.

1. Is the primary enterprise veal or dairy-beef, with veal as a specialty variant?
2. One `veal_calf` id, or a calf class on the existing dairy and feedlot herds?
3. Individual hutches, group housing, or both as a welfare-versus-labour choice?
4. Are bob veal (days old) and rose veal (weeks old) separate products or age classes of one?
5. Does the model need a dairy-beef sire choice, or is the calf simply bought at auction?

## Acceptance ideas

- Adding the calf rows leaves every existing run byte-identical.
- A calf cannot be sold without colostrum handling or during a withdrawal.
- Hutch and group housing differ in welfare and labour, and capacity is enforced.
- A dairy-beef calf routed to the feedlot earns a different price path from a veal calf.
- Mortality and feed cost make the enterprise unprofitable at low veal prices over 200 seeds.
- Veal and dairy-beef prices diverge by class and season.
