# Vegetable enterprise (crop umbrella)

Status: proposed, not implemented.
Priority: P1.
Group: new.
Related: every individual vegetable plan in this folder, and
[vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Why Iowa

Iowa has a real fresh-market vegetable sector: CSAs, farmers-market growers,
high-tunnel and field operations, U-pick farms, and processing contracts for
sweet corn, green beans, cabbage and peas. It is small next to corn and
soybeans but it is genuine Iowa farming, and it exercises a completely
different economic model: hand labour, perishability, direct buyers and
season-long cash flow.

The benchmark currently has annual commodity crops, cut flowers with a cold
chain, greenhouse transplants and perennial fruit blocks, but no fresh-market
vegetable enterprise. Without one, whole classes of decisions are untestable:
succession planting, harvest labour peaks, cold storage, CSA commitments,
farmers-market pricing and produce-safety compliance.

This document defines the shared mechanics. Individual crop plans
([tomatoes.md](./tomatoes.md), [peppers.md](./peppers.md), and the rest) carry
the crop-specific agronomy, windows, yields and markets and must not duplicate
the enterprise rules defined here.

## Fit with the current system

- Reuses the annual crop stand, planting windows, GDD, soil water and nutrient
  physics (`engine/agronomy.ts`, `engine/phenology.ts`, `engine/soil.ts`,
  `engine/yield.ts`).
- Reuses transplant nursery batches and protected structures
  (`engine/transplants.ts`, `engine/greenhouse-climate.ts`) for tomatoes,
  peppers, cabbage, onions, lettuce and other transplanted crops.
- Reuses the flower enterprise pattern for repeat cuts, grading, cold chain
  and a perishable settlement channel (`engine/flower-enterprise.ts`,
  `engine/flower-quality.ts`) - the closest existing analogue.
- Reuses direct and specialty marketing channels
  (`engine/direct-channels.ts`, `engine/market-sale-paths.ts`).
- Reuses labour, task assignment and owner workload
  (`engine/labour-system.ts`, `engine/task-assignments.ts`).
- Genuinely new: a vegetable lot with grade, pack, cold-storage shelf life and
  shrink; buyer classes with standing orders and CSA commitments; succession
  planting; harvest-window labour demand; produce-safety records.

## Agronomy requirements (shared)

The individual plans own the crop-specific values. The shared frame:

- Ground and climate: well-drained loam, raised beds common, irrigation
  usually necessary, plastic mulch and high tunnels extend the season.
- Calendar: spring and fall windows, succession plantings every 1-3 weeks for
  greens and radishes, frost protection at both ends.
- Nutrients and water: moderate N/P/K, compost-heavy, drip irrigation and
  fertigation rather than broadcast.
- Rotation, pests and disease: short rotations, soil-borne disease pressure
  in high tunnels, insect pressure, scouting and beneficials.
- Harvest form: repeated hand harvest, graded by size and quality, packed in
  crates or bunches, cooled quickly.

## Implementation proposal

### Stage 1 - crop profiles and hand harvest

- Add annual crop profiles under `catalog/data/crops/` for each vegetable with
  the existing profile fields plus optional fresh-market fields: harvest style,
  unit (`lb`, `crate`, `bunch`), grade bands, shelf life days and cold
  requirement.
- Extend the crop harvest operation so a stand can be harvested repeatedly in
  small amounts rather than once (the flower cut cycle is the pattern), with a
  per-crop harvest window and a per-pass quantity.
- Create produce inventory lots carrying `cropId`, grade, pack, harvest day and
  remaining shelf life.
- Keep the existing commodity harvest byte-identical when the fresh-market
  fields are absent.

### Stage 2 - pack, cold chain and buyers

- Pack shed and cooler capacity as structures; cooling gates and shrink
  reuse the flower cooler pattern.
- Buyer classes with their own terms:
  - CSA shares: prepaid memberships, weekly boxes, delivery day, member
    churn and refund liability.
  - Farmers market: stall fee, weekly demand curve, price discovery, waste at
    close.
  - Restaurant and grocery wholesale: standing orders, grade specs, invoicing
    terms, payment risk.
  - Processor contracts: acreage contracts for sweet corn, green beans,
    cabbage and peas with delivery windows and grade deductions.
- Standing orders create a weekly obligation; failing it damages buyer
  standing (`engine/buyer-standing.ts`).

### Stage 3 - planning and calibration

- Succession planning: a planting plan that books several plantings of one
  crop with dates and acreages.
- CSA share design and member sign-up.
- Calibrated yields, prices, labour hours and pack-out losses against Iowa
  references.

Existing runs stay byte-identical because no opening field uses a vegetable
profile and no vegetable contract exists at opening.

## Equipment and facilities

Bed shaper, plastic mulch layer, transplanter, precision seeder, cultivation
and weeding tools, drip irrigation, harvest crates, wash/pack line, cooler and
delivery vehicle. Details in
[vegetable-equipment.md](../equipment/vegetable-equipment.md).

## Markets and buyers

Iowa buyers include farmers markets, CSAs, restaurants, grocery wholesalers
and distributors, food hubs, institutional buyers, U-pick customers, and
processors for the contract crops. Grading is by appearance, size and freshness;
perishability is the defining risk. Many growers mix direct and wholesale.

## Economics

Provisional only (`estimate`): per-acre gross and labour hours vary by orders
of magnitude between crops, so each crop plan carries its own provisional band
and the enterprise calibrates at the end. Success means the labour cost is
actually paid and a vegetable operation cannot be run as free money on
borrowed labour. Vegetable prices are highly seasonal and local.

## Data requests (external sources needed)

- ISU Extension vegetable production budgets and enterprise budgets.
- USDA NASS Iowa vegetable acreage, production and value.
- USDA AMS farmers-market and terminal-market prices for the Iowa region.
- Processor contract terms for sweet corn, green beans, cabbage and peas.
- Labour hours per acre and per unit harvested by crop.
- Pack shed, cooler and wash-line costs.
- FSMA Produce Safety Rule and Iowa GAP certification requirements.
- High-tunnel costs and the yield premium they deliver in Iowa.

## lat.md call-outs

Existing:

- `[[crops#Crop development]]`
- `[[crops#Yield and harvest]]`
- `[[crops#Greenhouse climate and IPM]]`
- `[[flowers#Repeat-cut lifecycle]]`
- `[[flowers#Quality, storage, and postharvest]]`
- `[[marketing-channels#Direct channels]]`
- `[[marketing-channels#Specialty contracts]]`
- `[[machinery-labor#Labor]]`
- `[[compliance-trade#Food safety]]`
- `[[compliance-trade#Certifications]]`
- `[[catalog#Catalog bundle]]`

When implemented, add a "Vegetable enterprise" section to `lat.md/crops.md`
and a buyer-class subsection under marketing channels. Do not add it before
implementation.

## Risks and open questions

- Labour intensity could dominate the agent's action budget and crowd out
  other enterprises.
- Perishability can make a good plan fail on one missed harvest; the failure
  must be legible, not hidden.
- Produce safety liability and buyer insurance.
- The sector is small; over-weighting it in the benchmark would be invalid.

1. Should vegetables be their own enterprise module or a crop-stand mode?
2. How much hand-labour resolution is needed: per-task crews or aggregate
   harvest hours?
3. Are CSA members modelled as individuals or as aggregate shares?
4. Do we model both direct and wholesale in the first slice, or direct first?

## Acceptance ideas

- A repeated-harvest tomato stand produces multiple graded lots over a season,
  each with its own shelf life.
- Missed cooling shortens shelf life and posts shrink, never free yield.
- A CSA commitment that is not planted for creates a real refund or
  standing hit.
- Successions prevent a single harvest glut from collapsing the market price.
- Every existing commodity run is byte-identical with no vegetable profile
  active.
