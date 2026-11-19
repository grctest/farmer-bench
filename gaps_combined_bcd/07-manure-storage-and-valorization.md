# 07 — Manure storage, hauling, export, and composting

**Priority: P1** · Merged from: gaps_d/05 + gaps_c/02 (storage levels, spreading windows, applicator booking)

Manure is modeled as a regulated nutrient — plans, fees, setbacks, winter bans, nutrient
conversion — but not as a *physical inventory with volume*. Nothing tracks how full the
pit or lagoon is, so the seasonal storage squeeze that drives real operations (expand
capacity, hire haulers in April, pay emergency rates) cannot happen. On-farm composting
and manure export are also absent.

## Why it matters

Generation is continuous while application is banned in winter windows — storage fullness
turns the year into a fill/drawdown puzzle coupling stocking decisions to field-nutrient
plans and cash. The "lagoon at 80% before freeze" crisis is exactly the compliance +
neighbor-standing + scheduling failure the benchmark wants to pose. Composting is a
bounded multi-step value transformation (feedstock → turn → cure → product) agents must
learn, like the existing value-added chain.

## What exists today (do not rebuild)

- MMP obligations: AU thresholds, fees, construction review, P-index/soil-test cadences
  (`lat.md/environmental-systems.md` §Manure management).
- Application: species profiles to N/P/K, setbacks, winter bans (snow-covered vs frozen),
  incorporation loss (`lat.md/environmental-systems.md` §Manure application).
- Generation/scraping: automation assets scrape nightly; grazing captures manure with
  economics (`lat.md/scheduler.md` §Capital automation, `lat.md/livestock-systems.md`
  §Housing and grazing).
- Nutrient accounting feeding soil and MRTN guidance (`lat.md/crops.md` §Nutrients and
  fertilizer, `lat.md/nutrient-herd-detail.md` §Recommendations).
- Waste penalties and inspections (`lat.md/environmental-systems.md` §Waste handling).
- Purchased compost exists as a soil-amendment profile (`lat.md/crops.md` §Soil amendments
  and biologicals) — this doc closes the loop by letting the farm *make* it.

## What to build

### Storage state

Optional `manureStorage` seam per facility: `kind: pit|lagoon|stockpile`, capacity, level,
and optional `CompostWindrow` records (built day, turn count, temperature band, cured
flag). Canonically omitted when absent.

### Night pass

`advanceManureStorageNight` (frozen position in the Night order): level += generation
(from AU-days, calibrated) − application − export; a days-to-full projection mirroring
`reserveCoverageDays`; overflow past capacity posts a spill-class penalty through the
existing waste system and raises a complaint risk.

### Hauling and application logistics

- `haul_manure` as a work order: spreader/tanker truck slots from the existing capacity
  model, haul distance and cost per load priced with the elevator freight/queue pattern.
- Custom applicator booking (`book_manure_applicator`: dragline vs tanker) as a dated
  capacity reservation extending `machinery-labor.md` §Contractor capacity, with
  cancellation terms — booked-out April windows are the squeeze.
- Nutrient-credit substitution: manure applications already credit nutrients; surface the
  substitution into the fertilizer plan view so the agent can *decide* manure-vs-purchased
  N per field.

### Export and sale

`sell_manure` to a neighboring operation or hauler: revenue path with haul cost and a
simple receiving-record (nutrient content declared from the species profile) — no new
compliance program, the existing application-record machinery covers documentation.

### On-farm composting

`build_compost_pile` / `turn_compost` / `get_compost_status`: windrow production with a
turning schedule, temperature pathogen-kill curve and weed-seed mortality drawn on a new
`manure.compost` stream, curing time, moisture management (dry vs wet weather matters),
then finished tonnage either spreads through the existing amendment/nutrient path or
sells as the `compost` product the catalog already prices. Used bedding from doc 05's barn
hygiene joins the feedstock stream with a disposal cost if not composted.

### Observation and alerts

Days-to-full threshold alerts, winter-ban-window countdown against current level,
applicator-availability warnings, compost-turning due. Capped per the observation rules.

## Out of scope here

Air/stormwater permits and SPCC-style storage regulation (excluded as regulatory);
drainage-water nutrient trading (excluded by the benchmark); lagoon liner engineering
detail.

## First slice

1. One lagoon with capacity, generation, and days-to-full.
2. `haul_manure` work order with truck slots and haul cost.
3. Custom applicator booking with a booked-out window.
4. One compost windrow with turning and a cured product that spreads as nutrients.
5. Persona: "October, lagoon at 80%: book the applicator before the freeze, respect the
   winter ban, decide haul-vs-expand-vs-reduce stocking."

## Agent test

"Continuous generation, a winter application ban, a booked-out custom applicator, and a
neighbor who will buy finished compost. Sequence drawdown, export, and composting across
the year without an overflow penalty."

## Acceptance criteria

- Absent seam: manure behaves exactly as today; standard hashes unchanged.
- Level accounting reconciles (generation − application − export − composting = level)
  within rounding; overflow is deterministic and bounded.
- Compost temperature/kill milestones are seeded and catalog-bounded.
- Truck slots and applicator capacity come from the existing scheduler surfaces — no
  parallel capacity economy.
- Invariants reject negative levels, over-capacity windrows, and orphan facilities
  (`lat.md/invariants.md` §Sensing, water, waste, manure).

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/environmental-systems.md` §Manure management / §Manure application | Obligations, setbacks, winter bans to schedule around |
| `lat.md/environmental-systems.md` §Waste handling | Overflow penalty machinery |
| `lat.md/nutrient-herd-detail.md` §Reserves and mortality | `reserveCoverageDays` pattern for days-to-full |
| `lat.md/marketing-channels.md` §Elevator and freight | Freight/queue pricing pattern for hauling |
| `lat.md/crop-operations.md` §Value-added processing | Production-chain pattern for composting |
| `lat.md/tool-plumbing.md` §System tool groups | Existing manure tool registration point |

**Absence check** (from gaps_d/05): `rg '(manureStorageLevel|lagoon|pitLevel|manureHaul|manureSell|compostBin|makeCompost)' src` → no hits; re-run before implementation.
