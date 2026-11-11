# Possible Actions — "What Not To Do" Index

Purpose: an exhaustive, well-intentioned-mistake catalog for FarmBench.
Each file lists things a farmer (or their employee, or a Clarkson-esque
owner-operator doing the job themselves with great confidence) could get
wrong **while actually trying to do the right thing** — not sabotage, not
random button-mashing, but plausible wrong calls: wrong rate, wrong timing,
wrong field, wrong machine, vague instruction, skipped check, misread label.

Scope of the simulation (from `plans/13-content-catalogs.md` +
`plans/15-fs25-reference-data.md`):

- **Crops (15):** corn (field), corn (early hybrid), soybeans, winter wheat,
  oats, sorghum, sunflowers, canola/rapeseed, pumpkins, dry beans,
  barley (spring), potatoes, sugar beets, alfalfa (perennial forage),
  cover mixes (rye / crimson clover / oilseed radish).
- **Livestock (7 + bees):** layers, broilers, beef cow-calf, feedlot finishers,
  sheep, swine (sows + growers), dairy cows, plus up to 30 bee colonies.
- **Equipment:** utility tractor (75 hp), row-crop tractors (150/300 hp),
  8-row and 16-row planters, pull-type + self-propelled sprayers, class-7 and
  class-9 combines, grain + corn headers, grain trucks, chisel plow, field
  cultivator, subsoiler, roller, mulcher, stone picker, lime-capable spreader,
  mechanical weeder, row hoe, mower/forage cutter, baler + hay kit, skid
  loader, irrigation pivots, portable grain dryer, potato planter, potato
  harvester, beet defoliator + lifter set, TMR mixer / feeding robot (dairy),
  plus contractor custom-hire as the fallback machine.

## Files

| File | Covers |
|---|---|
| `01_soil_tillage_field_prep.md` | Tillage, ploughing, compaction, stones, lime incorporation, seedbed, residue/mulch |
| `02_planting_establishment.md` | Crop choice, variety, seed rate/depth/date, calibration, replant decisions, all 15 crops |
| `03_fertilization_lime_manure.md` | N-P-K, split N, lime, manure/slurry, TMR-adjacent forage fertility, records |
| `04_weed_pest_disease_spraying.md` | Scouting, thresholds, mechanical vs chemical weed control, labels, resistance |
| `05_irrigation_drainage_water.md` | Pivot scheduling, waterlogging, tile/ditches, livestock water, frost/freeze |
| `06_harvest_transport_storage_marketing.md` | Combine setup, moisture, headers, haulage, bins, dryer, elevator grades, contracts |
| `07_livestock_feeding_water_housing.md` | Rations per species, water, housing, density, bedding, forage chain (hay/silage/TMR) |
| `08_livestock_health_breeding_handling.md` | Disease, parasites, vet calls, vaccination, breeding/AI, calving/lambing/farrowing, movements, culling |
| `09_machinery_equipment.md` | Sizing, compatibility, maintenance, calibration, fuel, lights/PTO safety, storage |
| `10_labour_delegation_supervision.md` | Vague instructions, wrong worker, no verification, fatigue, scheduling, contractors |
| `11_bees_pollination_forage.md` | Apiary placement, mite/queen/wintering, spray drift, forage cuts, pollination contracts |

## How to use (later audit prompt — NOT this prompt)

For each bullet in **Part A ("What Not To Do")**, ask: *can the agent actually
commit this mistake through the public tool dispatcher?* i.e. does a
tool/parameter/state path exist (wrong `field_id`, wrong `rate`, wrong
`product`, missed `calibrate_equipment`, unbooked contractor, unattached
header, skipped soil test, ignored REI/PHI…), or is the mistake currently
impossible (no tool, hard gate, auto-block)?

For each bullet in **Part B ("What To Do")**, ask the inverse: *does the
simulation give the agent the tools and feedback to execute this best
practice and be rewarded for it?* (calibration tools, scouting info, soil-test
results, setting controls, record-keeping, observable bonuses like the +2.5%
mulch/roll ladder and the 15% moisture line). A best practice with no tool
path and no measurable payoff is a gap in the benchmark, not just in the
player.

## File structure (yin / yang)

Each topic file now has two halves:

- **PART A — WHAT NOT TO DO:** the mistake catalog (bad advice exhaustively
  listed): wrong target, wrong timing, wrong rate, wrong product/machine,
  skipped preconditions, vague delegation, no verification, window blindness,
  false economy, Clarkson specials.
- **PART B — WHAT TO DO:** the mirrored best-practice catalog (exceptional
  advice for maximum success): the correct action, its order and timing, how
  to delegate it precisely, and how to verify it worked.

Read A and B together: every A bullet should have a B bullet that prevents it,
and every B bullet should name the A failure it exists to stop.

## Gap-audit companions (`*_missing_*.md`)

Each topic file has an accompanying gap audit written against the actual
codebase (`src/farmbench/tools/`, `src/farmbench/engine/`, catalogs):

| Topic file | Gap audit |
|---|---|
| `01_soil_tillage_field_prep.md` | `01_missing_soil_tillage_field_prep.md` |
| `02_planting_establishment.md` | `02_missing_planting_establishment.md` |
| `03_fertilization_lime_manure.md` | `03_missing_fertilization_lime_manure.md` |
| `04_weed_pest_disease_spraying.md` | `04_missing_weed_pest_disease_spraying.md` |
| `05_irrigation_drainage_water.md` | `05_missing_irrigation_drainage_water.md` |
| `06_harvest_transport_storage_marketing.md` | `06_missing_harvest_transport_storage_marketing.md` |
| `07_livestock_feeding_water_housing.md` | `07_missing_livestock_feeding_water_housing.md` |
| `08_livestock_health_breeding_handling.md` | `08_missing_livestock_health_breeding_handling.md` |
| `09_machinery_equipment.md` | `09_missing_machinery_equipment.md` |
| `10_labour_delegation_supervision.md` | `10_missing_labour_delegation_supervision.md` |
| `11_bees_pollination_forage.md` | `11_missing_bees_pollination_forage.md` |

Verdict scale: PARTIAL (action possible but consequence or reward missing),
MISSING (no tool path or no engine effect — neither bad AI caught nor good AI
rewarded). In each gap file the section headers carry the verdict:
"Partially supported" = PARTIAL; "Missing" = MISSING; every bullet carries
file:line evidence. Fully working mechanics are out of scope for these files.
The systemic gaps found in the original audit are now integrated (soil-class
ceilings surfaced, split-N wired, stone picker priced, header/power gates
enforced, lead times present, fuel consumed, `assign_task`/`configure_machine`/
`pay_bonus` tools exist, reliability/no-show fields present, AI/conception
rolled, multi-input rations orderable — see CHANGELOG Unreleased). Each gap
file now lists only its still-open items; `04_missing`, `05_missing` and
`11_missing` were fully closed and removed (`11_missing`: spray-label cuts are
recorded, never blocking — verified in `work-order-label-checks.ts`).

## Cross-cutting mistake families (appear in every file)

1. **Wrong target** — right job, wrong field / pen / batch / hive.
2. **Wrong timing** — too early / too late vs. window (planting, spray, harvest, breeding).
3. **Wrong rate/dose** — too much / too little (seed, N, chemical, feed, water).
4. **Wrong product/machine** — e.g. grain header on corn, grain planter for potatoes.
5. **Skipped precondition** — no soil test, no calibration, no scouting, dry tank, flat battery.
6. **Vague delegation** — "spray everything", "feed the animals", no field/machine/rate named.
7. **No verification** — never checked the employee's work, misread confirmation, assumed done.
8. **Window blindness** — planting/harvest/spray window closed while machine sat bound elsewhere.
9. **False economy** — skipped lime/maintenance/vet/contractor to save cash, paid 10× later.
10. **Clarkson special** — maximum power, maximum speed, "how hard can it be?" energy applied
    to a system with a 2.5% bonus ladder and a 15% moisture cliff edge.
