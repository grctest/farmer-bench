# 08 — Species-specific husbandry beyond generic herds

FarmBench's livestock model is strongly cattle/dairy-shaped, with generic per-species rations, growth curves and housing caps (`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Nutrition and growth`). Poultry, small ruminants, and working/farm dogs have only shallow or generic treatment. Adding species-specific chores would substantially widen the animal-care tasks available to agents.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/species-husbandry.ts` adds an optional species-detail herd seam with six paid, species-gated chores — brooder checks, litter management, egg collection, hoof checks, parasite checks and guardian-dog walks — that change litter condition, egg product units and herd health, plus due-chore alerts. Tools: `register_species_detail`, `perform_species_chore`, `get_species_status`. See `lat.md/livestock-systems.md#Species-specific husbandry` and `tests/unit/engine/species-husbandry.test.ts`.

Not yet implemented: egg grading and direct sale, species-specific welfare premiums, and per-animal detail for poultry/small ruminants.

## What exists today

- Generic species rations, growth curves and lifecycle baselines — `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`.
- Wool shearing and fish ponds — `lat.md/livestock-systems.md#Routine procedures`.
- Apiary is richly modelled — `lat.md/livestock.md#Apiary`.
- Dairy is richly modelled — `lat.md/livestock.md#Dairy and processing`.
- Routine procedures (dehorning, castration, tagging, hoof trimming, dental) — `lat.md/livestock-systems.md#Routine procedures`.
- Housing kinds, stocking density, grazing — `lat.md/livestock-systems.md#Housing and grazing`.

Missing: species-specific daily chores and health/production constraints for poultry (broilers/layers/turkeys), sheep/goats, and working animals.

## The gap

- **Poultry** — brooding/heat lamps and temperature curves, litter management, vaccination programmes, beak trimming, lighting schedules, egg collection and grading (egg collection exists only as an automation effect in `lat.md/scheduler.md#Capital automation`), flock-uniformity and cannibalism risk, and tight biosecurity/downtime between flocks.
- **Sheep/goats** — lambing/kidding management, shearing (present as an annual clip but not as a timed welfare/temperature decision), hoof care, parasite grazing rotations with FAMACHA-style scoring, and predator protection.
- **Working/farm dogs and livestock guardian animals** — herding and predator-deterrence support, feeding and veterinary care; a small but real farm role that interacts with `lat.md/livestock-systems.md#Housing and grazing` predation bands and gap 03 (wildlife).
- **Species-specific housing and welfare standards** — the current `HOUSING_GUIDE_MATRIX` is free-range vs. confinement bands (`lat.md/community-welfare.md#Housing and pasture`), not species-specific welfare metrics.
- **Species-specific products and grading** — eggs, wool, goat milk and meat cuts have distinct quality and marketing paths beyond the generic `sellLivestockProduct` (`lat.md/tool-plumbing.md#Livestock sales and processing`).

## Why it matters for an AI agent

Each species has a different daily chore cadence and a different set of warning signs. An agent must schedule and delegate species-appropriate tasks, interpret species-specific health signals, and choose housing/stocking strategies. Without this, "livestock" collapses into a single generic optimisation, which is a shallow test of animal-care competence.

## Implementation sketch

1. **Catalog (`lat.md/catalog-loaders.md#Animals, apiary, genetics`)**: add species-specific profiles — brooding temperature curves, lighting programmes, litter/cooling needs, parasite cycles, lambing/kidding windows, guardian-animal requirements, and product grades.
2. **State (`lat.md/state-seams.md#Herds, community, and compliance`, `lat.md/livestock.md#Detail levels`)**: add an optional `speciesDetail` seam with poultry flock parameters (age, uniformity, litter condition, lighting), small-ruminant parameters (parasite score, hoof date, shearing due), and guardian-animal assignments.
3. **Systems (`lat.md/livestock.md#Livestock and apiary`, `lat.md/livestock-systems.md#Welfare and husbandry`)**: extend `updateLivestock` with species-specific daily passes — brooding temperature risk, litter ammonia, egg production/laying curve, parasite build-up under grazing, and predation risk mitigated by guardians.
4. **Work orders (`lat.md/scheduler.md#Work orders`, `lat.md/engine-support.md#Timing and task assignment`)**: new chores `check_brooder`, `manage_litter`, `collect_eggs`, `grade_eggs`, `lambing_check`, `shear_sheep`, `hoof_check`, `walk_guardian_dogs` — delegable with instruction-quality grading and attendance rolls.
5. **Products and marketing (`lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/marketing-channels.md#Direct channels`)**: add egg grading and direct/CSA egg sales, and goat-milk product paths, reusing direct-channel capacity and standing logic.
6. **Tools (`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-plumbing.md#Livestock tools`)**: extend `manageLivestock` action tables with species-scoped actions; add `get_species_status` observations.
7. **Scoring/validity (`lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Calibration and performance`)**: species-specific product values and mortality bands; calibrate against published poultry/small-ruminant baselines.

## Accelerators

- `lat.md/livestock.md#Apiary` and `lat.md/livestock.md#Dairy and processing` are complete examples of a species-specific enterprise added on top of the generic herd path — replicate their structure for poultry and small ruminants.
- `lat.md/scheduler.md#Capital automation` already models egg collection as an automated effect, so manual egg collection is a natural addition to the `animalCareToolEntries` group (`lat.md/tool-catalog.md#Field and animals`).
- `lat.md/livestock-systems.md#Routine procedures` gives the skill-gated, costed, complication-rolling chore template.
- `lat.md/livestock-systems.md#Housing and grazing` gives stocking and rotation rules that parasite and guardian mechanics can build on.

## Acceptance signals

- An agent running a poultry or small-ruminant enterprise faces different daily decisions and risk profiles from a cattle-only farm.
- Neglecting species-specific chores (brooding temperature, litter, parasite checks) produces measurable mortality, grade and welfare-premium losses.
- Generic-herd runs remain unchanged when species-detail seams are absent.
