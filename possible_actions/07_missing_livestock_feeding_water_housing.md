# 07_missing — Gap audit: livestock feeding, water & housing

Companion to `07_livestock_feeding_water_housing.md`. Same method and verdict
scale as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Forage chain without phase rations.** `manage_pasture` assign/status/cut
  hay|silage exists, but broilers eat `layer-ration` — no starter/grower/
  finisher SKUs (`tools/registry/field-work.ts:640-689`,
  `catalog …/animals.json:27`). The phase-change timing skill is untestable.
- **Water mechanics generic.** Catalog sets L/head/day (dairy 80, swine 8) but
  the tool takes flat `quantityL` — no trough-space/flow math
  (`engine/livestock.ts:790`,
  `catalog …/animals.json:121`). Sizing water to headcount precisely is
  unrewarded.
- **Minerals without toxicity.** `supplement_minerals` drains daily with
  `deficiencyFlags`, but no cattle-mineral→sheep copper-toxicity check
  (`tools/registry-livestock-followups.ts:295-370`,
  `engine/livestock.ts:637-657`). Half the mineral skill (deficiency) works;
  the lethal half does not.
- **Shearing committable, unrewarded.** `husbandry_task shear` costs $20 with
  `healthDelta: 0` — no wool-yield or heat/flystrike effect in the tick
  (`engine/care.ts:74`). Shearing before heat is roleplay.
- **Growth timing observable but unenforced.** `growth_curve`/cohort status and
  FCR gain exist (feedlot 7.0, swine 3.2, broiler 1.9,
  `engine/livestock.ts:499-513,884-908`); single-feed bins make "bin dictates
  curve" automatic rather than skilful.

## Missing

- **The "forgot soy" trap cannot bite.** Soy-meal/cattle-grain/mineral-mix
  exist in `feed.json`, but no species lists them in `feed[]` — so
  `manage_livestock feed` rejects them with `INSUFFICIENT_INVENTORY`
  (`tools/registry/livestock.ts:91-101`, `catalog …/animals.json:9-45`). The
  signature multi-input ration failure (file 07's centerpiece, and the swine
  "grew corn, forgot soy" classic) is impossible to commit; conversely the
  correct complex ration cannot be built either. Feed skill collapses to
  bin-level bookkeeping.
- **Feed hazards.** No moldy-feed/mycotoxin, acidosis/bloat from sudden
  switches, or species cross-use checks — `feedHazardHealthFactor`
  (`engine/livestock-health.ts:112`) has no feed-path caller. "Feed the
  sweepings to waste nothing" is free.
- **Thermal micro-environments.** No brooder-temperature/piling/smothering,
  farrowing creep-zone, or predator-proofing parameters — only a generic 3%/
  night fox raid on `range` housing (`engine/livestock.ts:519-537`). The
  environment-management skill is unscored.
- **Night-check delegation.** No `assign_task`/night-round tool exists (whole-
  tools grep confirms absence); labor registry holds only
  hire/schedule/fire/train (`tools/registry/labor.ts:22-261`). The lambing-
  watch rota — file 07's key delegation advice — has no tool path.

## Implementation contract (verified gaps only)

Do not reimplement: `manage_pasture` assign/status/cut already exists; `manage_water` already fills, thaws, tests quality, treats unsafe water and repairs failed water systems; water already has frozen-fraction and quality state; `husbandry_task` already records feed/water/bedding/clean/vaccinate/deworm/foot-trim/shear/inspect/vet/dispose.

Build this next, in this order:

1. **Complete rations by species:** extend the animal catalog `feed[]` lists so every species can actually load its documented ration (broiler grower/finisher phases, swine base grain + protein + roots, mineral mixes where required). Validate multi-input completeness at feed time; reject or downgrade incomplete rations instead of silently feeding only layer ration.
2. **Feed hazards and transitions:** wire the existing `feedHazard` / `feedHazardHealthFactor` helpers into the feed path; add moldy-feed, sudden-switch acidosis/bloat, and species cross-use checks with explicit codes. Test that sweepings and abrupt ration changes have health consequences.
3. **Phase-change discipline:** make broiler phase rations and dairy TMR components time-sensitive: missing a scheduled phase or ingredient downgrades growth/milk through the existing FCR and TMR paths rather than a new parallel growth model.
4. **Water sizing and freeze discipline:** compute trough/flow adequacy from headcount and reserve state; keep the existing thaw/test/treat/repair actions and make unheated systems freeze on schedule in cold snaps. Test full vs empty reserves, frozen vs thawed waterers, and failed water-system repair.
5. **Thermal micro-environments:** add brooder temperature/piling/smothering, farrowing creep-zone warmth, and stock-proofing/predator parameters on top of the existing housing and fox-raid logic. Keep one health model; do not duplicate `livestock.ts`.
6. **Chore delegation:** extend the one-off task path for night checks, lambing-watch rotas, scouting transects, water rounds and records filing. If the registry gains `assign_task`, it must validate worker/skill/certification, bind hours, write an auditable ticket, and feed the existing fatigue/morale/injury systems.
