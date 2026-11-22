# Stage 3 — Gestation

Once a herd is bred, gestation must advance across the season with loss risks along the way. `lat.md/livestock-systems#Genetics and breeding` names `[[src/farmbench/engine/livestock-breeding.ts#advanceGestation]]` and `BREEDING_WINDOWS` as the reproduction drivers.

## Intended behavior

`advanceGestation` should move a bred female toward the species due date and expose calving or loss; the Night livestock tick should call it for each herd. The prompt explicitly expects "gestation advance with loss risks along the way."

## What works now

- Gestation advances nightly and calving works. `[[src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation]]` (`:229-268`) is called from `src/farmbench/engine/livestock-tick.ts:338` and uses `advanceGestation` as the single due-date authority. Probe: a herd bought at `daysBred:282` reached `daysBred:283` at the first Night, reopened to `status:'open'`, and added head.
- Species windows are defined and used: cow 283 d, ewe 147 d, doe 150 d, sow 114 d (`BREEDING_WINDOWS`, `src/farmbench/engine/livestock-breeding.ts:32-37`). The `breed` tool defaults `gestationDays` from this table (`registry-livestock-husbandry.ts:227-231`).
- A `parturition` scheduled item is created at service with `dueDay = day + gestationDays` (`registry-livestock-husbandry.ts:458-467`) and consumed/published at calving (Stage 4).

## What is broken or missing now

- **No loss risk during gestation.** `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts:57-75`) increments `daysBred` and returns `calved:true` at the due date; there is no abortion, embryonic loss, returns-to-oestrus, stillbirth (outside dystocia) or nutrition/heat-driven pregnancy loss. A bred herd is guaranteed to carry to term unless it dies of general attrition. (CW-06.)
- **The rest of the herd can collapse while the pregnancy is intact.** In a probe, an unfed/unwatered bought herd went 10 → 6 → 2 → 0 head over three nights while `breeding.daysBred` kept incrementing (146 → 149). The pregnancy clock and survival clock are independent; the agent must continuously feed and water (`manage_livestock action=feed` requires a priced feed inventory lot via `order_input`) merely to keep the cow alive to term. This is expected husbandry, but there is no gestation-specific risk alert tying condition into pregnancy.
- **No condition-into-gestation feedback.** `advanceHerdGestation` builds a fake `BreedingFemale` with condition derived from `healthPct/20` (`livestock-breeding.ts:246-255`) but never uses condition for anything (it only asserts a 1..5 range), so poor body condition cannot reduce calving success. `[[lat.md/nutrient-herd-detail#Body condition and hazards]]` is not connected to gestation outcome.

## Exact fixes

1. Add a seeded pregnancy-loss draw to `[[src/farmbench/engine/livestock-breeding.ts#advanceGestation]]` (new `breeding.loss` stream) driven by `conditionScore`, heat and disease severity; on loss return `status:'open'` with a `PREGNANCY_LOST` notice instead of `calved:true`, and clear the scheduled `parturition` item.
2. Surface a `gestation_risk` alert in `[[src/farmbench/engine/observe.ts#buildObservation]]` when condition is below the breeding floor or health is low for a bred herd, naming `get_herd_status` and the feed/water tools.
3. Feed the real `herd.conditionScore` into the gestation risk model rather than the current health-derived placeholder at `livestock-breeding.ts:250`.
