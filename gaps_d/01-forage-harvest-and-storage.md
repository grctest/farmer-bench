# Gap 01 — Forage harvest and storage depth

**Priority: P0** · Kind: production depth

Hay and silage already exist in FarmBench as *products* — `cut hay/silage` on the pasture tool
turns standing forage into inventory lots, rations draw hay/silage FIFO from inventory, late
cuts trade tonnage for feed value, and contractor `baling` capacity is bookable — but the
harvest chain between "standing grass" and "feed in the manger" is a single instant action.
Real forage farming is a multi-day race against weather, and that race is where agents make
their most interesting sequencing decisions.

## What exists today (do not rebuild)

- Standing forage, pasture assignment, grazing rotation, rest days, residual floors
  (`lat.md/livestock-systems.md` §Housing and grazing, `lat.md/crops.md` §Intercropping and
  polyculture).
- `cut hay/silage` tool action with late-cut quality penalty via `feedQualityFromValue`
  (source: `tools/registry/field-work.ts`), plus baling as a contractor job type
  (`lat.md/machinery-labor.md` §Contractor capacity).
- Stored-forage consumption, winter reserve top-up, reserve coverage days, feed-quality score
  ("poor silage quality (0–100 score, when measured)") — `lat.md/nutrient-herd-detail.md`
  §Reserves and mortality, `lat.md/livestock-systems.md` §Nutrition and growth.
- Forage price factor with rain haircuts at harvest (`lat.md/crop-operations.md`
  §Harvest losses and field history), alfalfa stand-age quality
  (`lat.md/crop-operations.md` §Quality grading).
- Grain storage depth as the *pattern to copy*: bin prep multipliers, spoilage, heating risk,
  mycotoxin index, aeration (`lat.md/crop-operations.md` §Hauling and storage).

## What is missing

1. **Harvest work-order chain.** No `mow` / `condition` / `rake` / `bale` / `chop` / `wrap`
   work orders — no crew-hours, machine wear, fuel, or daylight consumed by forage harvest.
   The instant `cut` action cannot be raced against a rain forecast.
2. **Curing and bale moisture.** Hay must dry to safe moisture (<~20% baled, higher for
   wrapped haylage); no moisture-at-baling state means no heating/molding risk, no distinction
   between barn-safe and field-risk bales. (Verified absent: no `baleMoisture`/`baleHeating`
   in `src/`; the grain-handling catalog even notes wet-baling spontaneous combustion as an
   uncalibrated hazard the engine does not model.)
3. **Bale storage outcomes.** Stack/roof vs field storage, bale heating and spoilage over
   winter, net-wrap vs twine effects — none modeled; only grain bins have storage prep and
   shrink (`lat.md/crop-operations.md` §Hauling and storage).
4. **Silage harvest and fermentation depth.** Chop timing (e.g. half-milk stage) affects a
   quality score that exists only "when measured"; missing: bunker/bag/tower fill density,
   oxygen ingress, cover/weights, fermentation temperature, feedout-front spoilage,
   inoculant decisions. Yard-runoff awareness of silage effluent exists in drainage but the
   silage pile itself is inert (`lat.md/land-water.md` §Drainage).
5. **Forage quality testing.** No equivalent of `soil-test` for forage: RFV/RFN/CP/mold tests
   with cost, turnaround, and a noisy result that sets lot feed value. Agents currently guess
   ration quality from lot value/weight.
6. **Forage marketing lots.** Hay sold as commodity lots only; no small-square vs round vs
   baleage grade bands, no direct-to-neighbor hay sale channel distinct from elevator paths
   (`lat.md/marketing-channels.md` covers grain direct channels, not forage).

## Why this matters for agentic evaluation

- **Multi-day weather-window optimization**: mow now (risk rain on curing hay) vs wait (lose
  standing quality) vs chop early (silage) vs bale late (tonnage, worse quality). This is the
  classic farmer scheduling dilemma and exercises forecast use, work-order preemption
  (`lat.md/scheduler.md` §Scheduling loop), and carry-over/resume rules
  (`lat.md/scheduler.md` §Carry-over and resume).
- **Winter feed planning under uncertainty**: reserve coverage days already project shortfall;
  with real harvest outcomes the agent must decide buy-forage vs grow-it vs sell-cattle, a
  long-horizon tradeoff with terminal-NAV consequences.
- **Quality-vs-volume decisions** mirror the existing calibrated drydown/quality systems, so
  they are scoreable without new scoring machinery.

## Implementation sketch

- **Work orders**: add `mow`, `rake`, `bale`, `wrap`, `chop` to `WORK_ORDER_OPERATIONS` with
  coverage masks over pasture acres; physics via `planOperation` (`lat.md/engine-support.md`
  §Memory and physics) so fuel/wear post through the scheduler as usual
  (`lat.md/scheduler.md` §Capacity).
- **State**: optional `forageHarvest` field/herd seam (moisture-at-baling per lot, storage
  location enum `barn|field|bag|bunker`, stack age) — canonically omitted when absent
  (`lat.md/design-decisions.md` §Realism behind data presence).
- **Night pass**: `advanceForageStorageNight` — heating/mold roll on a new `forage.storage`
  RNG stream, feedout-front spoilage for bunkers, inoculant benefit decay. Register in the
  Night composer only behind domain presence (`lat.md/finance-night.md` for ordering
  discipline; system-set assertion in `lat.md/simulation.md` §Tick ordering applies).
- **Tools**: extend the existing pasture tool (`cut` → work-order create) plus
  `test_forage_lot`, `get_forage_status`; alerts for rain-window-open and stack-temperature
  through `buildObservation` (`lat.md/tools.md` §Observations).
- **Catalog**: baler/conditioner capacities, moisture thresholds, heating hazard bands — with
  source citations and provisional tags (`lat.md/catalog-domains.md` §Registers).
- **Invariants**: seam bounds + lot linkage in the extra pass (`lat.md/invariants.md`
  §Foundation and extra).
- **Tests**: unit specs with `@lat:` backlinks (`lat.md/testing.md` §Test specifications);
  confirm `standard` no-op hashes unchanged when the seam is absent (golden gate,
  `lat.md/testing.md` §Golden runs).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/crop-operations.md` §Hauling and storage | Storage spoilage/quality patterns to mirror |
| `lat.md/crop-operations.md` §Harvest losses | Existing forage rain-haircut pricing |
| `lat.md/scheduler.md` (work orders, capacity, carry-over) | Everything operational must route here |
| `lat.md/machinery-labor.md` §Machinery wear, §Contractor capacity | Wear/fuel posting; `baling` contractor already priced |
| `lat.md/nutrient-herd-detail.md` §Reserves and mortality | Consumer side: coverage days, condition drift |
| `lat.md/livestock-systems.md` §Nutrition and growth | Ration quality scoring hook (`feedQualityFromValue`) |

**Absence check**: `rg '(baleMoisture|hayCuring|curingRain|wrapBale|bunkerDensity|packDensity|feedout)' src` → no harvest/storage hits; `baling` only as contractor job.
