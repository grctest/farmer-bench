# 01 — Forage and feed production chain

**Priority: P0** · Merged from: gaps_b/01 + gaps_c/02 + gaps_d/01

Livestock already consumes feed through rations, reserves, and quality scores, and `cut
hay/silage` plus contractor `baling` exist as instant actions — but the farm cannot *make*
its own feed. Mowing, curing, baling, ensiling, storing, testing, budgeting, and feeding out
are the year's largest weather-sensitive, equipment-heavy, delegable work stream on a
livestock farm, and they are absent.

## Why it matters

For an agent this is a chain of dependent decisions: cut now or wait for the weather window;
hay, baleage, or corn silage; bale at what moisture; wrap or not; how much feed is actually
in the bunker and at what quality; buy hay, stretch the ration, plant emergency forage, or
cull. Winter-feed planning under uncertainty has terminal-NAV consequences, and the harvest
race exercises forecast use, work-order preemption, and carry-over/resume rules.

## What exists today (do not rebuild)

- Standing forage, pasture assignment, grazing rotation, rest days, residual
  (`lat.md/livestock-systems.md` §Housing and grazing; `lat.md/crops.md` §Intercropping and
  polyculture).
- Instant `cut hay/silage` action with late-cut quality penalty via `feedQualityFromValue`;
  baling as a bookable contractor job type (`lat.md/machinery-labor.md` §Contractor capacity).
- Feed reserves fill by id order, hunger/thirst tiers, coverage days, condition drift,
  daily mortality (`lat.md/nutrient-herd-detail.md` §Reserves and mortality).
- Forage price factor with rain haircuts at harvest; alfalfa stand-age quality
  (`lat.md/crop-operations.md` §Harvest losses and field history, §Quality grading).
- Rations, TMR components, ration evaluation, switch penalty, thermal intake, bunk space
  (`lat.md/livestock-systems.md` §Nutrition and growth).
- Grain storage depth as the pattern to copy: bin prep multipliers, spoilage, heating risk,
  mycotoxin index, aeration (`lat.md/crop-operations.md` §Hauling and storage).

## What to build

### Work-order chain

Add `mow`, `ted`, `rake`, `bale`, `chop`, `wrap`, `pack_silage`, `haul_forage`,
`feed_forage`, `renovate_pasture`, `seed_pasture` to the work-order operation set. They
consume crew, machines, fuel, wear, and daylight through the existing scheduler
(`lat.md/scheduler.md` §Work orders, §Capacity), with physics via `planOperation` /
`planZoneOperation` (`lat.md/engine-support.md` §Memory and physics). The existing instant
`cut` action becomes work-order creation. Gate on trafficability
(`lat.md/crops.md` §Soil) and weather windows.

### Curing, moisture, and weather damage

- A curing state on the field: cut day, moisture decaying with humidity/temperature/wind
  from the seeded weather; rain on a curing windrow posts dry-matter and quality loss
  (draw on a new `forage` RNG stream; never reuse `weather` or `yield`).
- Moisture-at-baling per lot: baling above the package's safe band starts a heating/mold
  clock; wrapped baleage targets higher moisture. Wet bales can spoil or (at extremes) heat
  dangerously — the grain-handling catalog already flags spontaneous combustion as an
  unmodeled hazard; give it a bounded hazard band.
- Chop-stage choice for corn silage (e.g. half-milk) sets the lot's quality score.

### Storage and fermentation

- Optional `forageHarvest` seam: lots with `storageUnitId`, storage kind
  `barn|field|bag|bunker`, stack age, moisture, quality band. Storage loss rates by kind
  (barn < tarped field < untarped); net-wrap vs twine as a priced choice.
- Silage: bunker/bag capacity, packing density, cover integrity, inoculant as a purchased
  input, fermentation shrink, feed-out face spoilage.
- Night pass `advanceForageStorageNight` (own position in the Night order, behind domain
  presence): heating/mold rolls on a `forage.storage` stream, silo-face advance, feed-out
  shrink.

### Forage testing and feed budgeting

- `test_forage_lot`: pay a lab fee, wait a seeded turnaround (results arrive days later —
  postal/lab latency, per doc 06's shared rule), receive a noisy RFV/CP/ADF/NDF result with
  optional nitrate and mycotoxin screens; the result sets the lot's feed value through the
  existing `feedQualityFromValue` hook.
- Feed budget: derived cover days per herd (extend `reserveCoverageDays` semantics) plus an
  agent-authored budget record; distinguish home-grown vs purchased feed in inventory;
  alert on projected deficit. Emergency levers: buy hay on the market, plant an emergency
  forage, stretch the ration (ration-switch penalty applies), or cull.
- Forage marketing: sell hay/silage lots with package-grade bands through the existing
  markets/inputs paths; buy-side for winter.

### Pasture renovation

`renovate_pasture` / `seed_pasture`: windowed, paid, multi-day improvement records
(frost seeding, interseeding, fertility) with stand-age regrowth logic — a forage stand has
its own multi-cut regrowth model, distinct from the annual crop stand. Do not reuse
`field.enterpriseUse` for a normal forage stand; that seam stays reserved for land
programs (`lat.md/land-water.md` §Reconsidered land enterprises).

### Tools (action-table preferred, one group)

`manage_forage` with actions `mow|ted|rake|bale|chop|wrap|store|test|feed|buy|sell`, plus
`renovate_pasture`, `get_forage_status`, `set_feed_budget`, `get_feed_budget`. Follow the
`manage_livestock` action-table pattern (`lat.md/tool-plumbing.md` §Livestock action
tables). Phase-gate everything; add dry-run only if the domain opts into
`DRY_RUN_DOMAINS`.

### Catalog

`forage.json`: species/cultivars (alfalfa, grass hay, oat hay, corn silage,
sorghum-sudan, cereal rye), cutting windows and regrowth days, target moisture bands by
package, rain-damage and late-cut loss curves, storage-loss rates by kind, test
cost/turnaround/noise, inoculant costs, renovation windows. Source or provisional-tag every
value (`lat.md/catalog-domains.md` §Registers and realism data).

### Observation and alerts

Cutting-window-open, rain risk on a curing windrow, bales heating, cover days below
threshold, forage-test result ready, feed-budget variance. All capped by the existing
observation rules (`lat.md/tools.md` §Observations).

### Integration points

- Feed cost savings show up as lower livestock cost, never a new revenue line. Home-grown
  forage enters NAV as inventory at a conservative valuation with the standard
  forced-liquidation haircut philosophy.
- Corn silage as an alternative harvest settlement on a corn field: a real feed-vs-grain
  tradeoff through existing harvest completion handlers.
- Exploit probes: grain-to-silage markup loop; buy-hay/bale/sell-arbitrage loop — the
  exploit suite must prove no risk-free circuit (`lat.md/validity.md` §Exploits,
  metamorphic, and counterfactual).

## Out of scope here

Feed forward-booking beyond the existing inputs market; forage crop-protection specifics
(covered by doc 03); manure on hay ground (doc 07 keeps the nutrient link); multi-year
forage rotation planning (excluded as multi-year planning).

## First slice

1. One hay crop (alfalfa or grass), one package (round dry hay).
2. `mow` → `rake` → `bale` work orders with curing moisture and rain damage.
3. Barn vs field storage with a spoilage Night pass.
4. `test_forage` and a feed inventory with derived cover days.
5. Two personas: a wet-forecast cut-now-or-wait decision, and a drought-year hay-buying
   decision.

## Agent test

"October inventory covers 70% of winter needs; spring hay price is volatile. Build a forage
plan: cut vs buy, race one more cutting against a rain forecast, keep the bunker within
capacity, and finish winter with zero stock-out and no spoiled-lot feed."

## Acceptance criteria

- Standard no-op and scripted runs stay bit-identical when the seam is absent.
- Feed inventory reconciles: produced + bought − fed − sold − spoiled = on hand.
- `assertStateInvariants` rejects negative inventory, over-capacity storage, and lots with
  impossible moisture/quality; the seam validates in the extra pass
  (`lat.md/invariants.md` §Foundation and extra).
- No risk-free arbitrage between grain, silage, and purchased feed, proven by an exploit
  probe.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/crop-operations.md` §Hauling and storage | Storage spoilage/quality pattern to mirror |
| `lat.md/crop-operations.md` §Harvest losses and field history | Existing forage rain-haircut pricing |
| `lat.md/scheduler.md` (work orders, capacity, carry-over) | Every operation routes here |
| `lat.md/machinery-labor.md` §Contractor capacity | `baling` booking already priced |
| `lat.md/nutrient-herd-detail.md` §Reserves and mortality | Cover-days and condition drift to extend |
| `lat.md/livestock-systems.md` §Nutrition and growth | `feedQualityFromValue` hook |
| `lat.md/weather.md` §Forecasts | Skill-limited forecasts drive the cut/wait decision |

**Absence check** (from gaps_d/01): `rg '(baleMoisture|hayCuring|curingRain|wrapBale|bunkerDensity|feedout)' src` → no harvest/storage hits as of writing; re-run before implementation.
