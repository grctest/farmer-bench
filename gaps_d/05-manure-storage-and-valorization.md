# Gap 05 — Manure storage, export, and on-farm composting

**Priority: P1** · Kind: waste-stream logistics

Manure is modeled as a *regulated nutrient*: management-plan thresholds and fees, application
records with setbacks and winter bans, nutrient conversion, incorporation timing, digester
digestate, and automated barn scraping. What is missing is manure as a *physical inventory
with volume*: nothing tracks how full the pit/lagoon/stockpile is, so the seasonal storage
squeeze — the reason real operations expand lagoons, hire haulers in April, or pay emergency
application rates — cannot happen. On-farm composting (a value-adding transformation of that
inventory) and manure sale/export are also absent. Verified absent: no
`manureStorageLevel`/`lagoon`/`pitLevel`/`manureSell`/`compostBin`/`makeCompost` handlers in
`src/`.

## What exists today (do not rebuild)

- Manure management plan obligations: AU threshold, initial/annual fees, construction
  permits, P-index and soil-test cadences, record retention (`lat.md/environmental-systems.md`
  §Manure management, `lat.md/compliance-trade.md` §Compliance filings).
- Application: species profiles → N/P/K, setbacks (200/50/800 ft classes), winter bans
  (snow-covered vs frozen ground), incorporation loss, method selection
  (`lat.md/environmental-systems.md` §Manure application).
- Generation/scraping: automation assets scrape manure nightly; grazing captures manure with
  economics (`lat.md/scheduler.md` §Capital automation,
  `lat.md/livestock-systems.md` §Housing and grazing).
- Nutrient accounting feeds soil and MRTN guidance (`lat.md/crops.md` §Nutrients and
  fertilizer, `lat.md/nutrient-herd-detail.md` §Recommendations).
- Digester → digestate returns nutrients through the soil path
  (`lat.md/enterprise-economics.md` §Diversified enterprises).
- Waste system: collection cadence, spill penalties, dead-stock deadlines, inspections
  (`lat.md/environmental-systems.md` §Waste handling).
- Compost exists only as a **purchased** soil-amendment profile
  (`lat.md/crops.md` §Soil amendments and biologicals).

## What is missing

1. **Storage capacity and fill level.** Pit/lagoon/stockpile volumes with daily generation
   from head count, seasonal drawdown from application windows, and no tracking means no
   "lagoon full before freeze" crisis — the central manure-management scheduling problem.
2. **Hauling logistics for export.** Spreader/tanker capacity, haul distance to field or to
   the receiving neighbor, and haul cost per load are not priced (application is priced, haul
   is not). Grain hauling has a full freight/queue model to copy
   (`lat.md/marketing-channels.md` §Elevator and freight).
3. **Manure sale / custom application by others.** Selling finished manure to a neighboring
   operation (or hiring a custom applicator) as a revenue/cost path — the contractor market
   exists for field jobs but not for manure (`lat.md/machinery-labor.md` §Contractor
   capacity).
4. **On-farm composting.** Windrow/pile production: turning schedule, temperature
   pathogen-kill curve, curing time, moisture management, weed-seed kill, finished-compost
   yield — then either spread as nutrients or sell as the amendment product the catalog
   already sells to others. Verified absent.
5. **Bedding recovery economics.** Used bedding as a manure-bulking/waste stream with
   disposal cost — waste system covers dead stock and spills, not bedding
   (`lat.md/environmental-systems.md` §Waste handling).

## Why this matters for agentic evaluation

- **Seasonal logistics under hard constraints**: application is banned in winter windows
  (`lat.md/environmental-systems.md` §Manure application) while generation is continuous —
  storage fullness turns the year into a fill/drawdown puzzle that couples livestock
  stocking decisions to field-nutrient plans and cash (haul vs expand vs reduce herd).
- **Cross-domain coupling without new scoring**: costs post to the ledger, nutrients post to
  soil, compliance notices flow from the existing MMP machinery — every effect is already
  scoreable via NAV.
- **Multi-step value transformation**: composting is a bounded production chain (feedstock →
  turning → cure → product) like value-added processing
  (`lat.md/crop-operations.md` §Value-added processing), a pattern agents already must learn.

## Implementation sketch

- **State**: optional `manureStorage` seam per facility: `capacityL`/`capacityT`,
  `levelL`, `kind: pit|lagoon|stockpile|compost`, plus `CompostWindrow` records (built day,
  turn count, temperature band, cured flag). Canonically omitted when absent
  (`lat.md/design-decisions.md` §Realism behind data presence).
- **Night pass**: `advanceManureStorageNight` — generation from AU (reuse
  `MMP_ANIMAL_UNIT_THRESHOLD` basis), scrape/collect inputs from automation
  (`lat.md/scheduler.md` §Capital automation), level += generation − application − export;
  compost temperature roll on a new `manure.compost` RNG stream with pathogen-kill
  milestone; overflow past capacity posts a `waste` penalty via the waste system
  (`lat.md/environmental-systems.md` §Waste handling).
- **Tools**: `get_manure_status` (level, days-to-full projection — mirror
  `reserveCoverageDays` in `lat.md/nutrient-herd-detail.md` §Reserves), `haul_manure`,
  `sell_manure`, `build_compost_pile`, `turn_compost`, `get_compost_status` — registered via
  the existing manure tool group (`lat.md/tool-plumbing.md` §System tool groups).
- **Haul path**: price haul with freight/queue math adapted from elevator hauling
  (`lat.md/marketing-channels.md` §Elevator and freight); truck slots bound capacity
  (`lat.md/scheduler.md` §Capacity).
- **Compost → product**: finished tonnage either applies via the existing amendment path or
  sells as `compost` product lots (`lat.md/crops.md` §Soil amendments and biologicals).
- **Alerts/invariants**: `MANURE_STORAGE_FULL_DAYS` alert threshold through
  `buildObservation`; level bounds and unit validation in the manure invariant pass
  (`lat.md/invariants.md` §Sensing, water, waste, manure).
- **Catalog**: facility profiles, generation rates per AU-day, compost cure days, haul rates
  — sourced/provisional (`lat.md/catalog-domains.md` §Registers).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/environmental-systems.md` §Manure management / §Manure application | Obligations, setbacks, winter bans to schedule around |
| `lat.md/environmental-systems.md` §Waste handling | Penalty/inspection machinery for overflow/spill |
| `lat.md/crop-operations.md` §Value-added processing | Production-chain pattern for composting |
| `lat.md/marketing-channels.md` §Elevator and freight | Freight/queue pricing pattern for hauling |
| `lat.md/finance-night.md` §Transfers and compliance | Night ordering discipline for the new pass |
| `lat.md/tool-plumbing.md` §System tool groups | Existing `manureToolEntries` registration point |

**Absence check**: `rg '(manureStorageLevel|lagoon|pitLevel|manureHaul|manureSell|compostBin|makeCompost)' src/*.ts` → no hits (manure appears only as plan/application/nutrient logic).
