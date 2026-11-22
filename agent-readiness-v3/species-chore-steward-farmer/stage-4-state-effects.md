# Stage 4 — State effects

## Intended behavior

`[[livestock-systems#Species-specific husbandry]]` promises that chores "change real herd state (health, litter condition or egg product units)" and that `[[src/farmbench/engine/species-husbandry.ts#performSpeciesChore]]` updates "litter condition, egg product units or check stamps". The seed-1 persona should see litter improve, eggs accumulate as a saleable product, and check stamps record that the work happened, with those effects surviving nightly settlement.

## What works now

- Every chore writes a timestamped stamp on `herd.speciesDetail`: `lastBrooderCheck*`, `lastLitter*`, `lastEggCollect*`, `lastHoofCheck*`, `lastParasiteCheck*`, `lastGuardianWalk*`, plus `lastChoreId/Day/YearIndex` (`src/farmbench/engine/species-husbandry.ts:109-161`). `get_species_status` returns the whole detail, so the stamps are observable.
- `manage_litter` raises `litterConditionPct` by 20 to a 100 cap, and `check_brooder` writes `brooderTempC` (`src/farmbench/engine/species-husbandry.ts:113-127`); seed-1 probe observed `litterConditionPct: 80` and `brooderTempC: 33`.
- **Egg product units are real and settle.** `collect_eggs` increments `productUnits`; `manage_livestock action=collect` draws that pool into a `productId: 'eggs', unit: 'egg'` inventory lot (`src/farmbench/tools/livestock/registry-livestock.ts:183-233,560-620`); `sell_product` sells it at the catalog 320c/dozen (`src/farmbench/tools/livestock/registry-livestock-sales.ts:210-216,252-255`). Seed-1 probe: 224 collected eggs sold for 6,203 cents.
- `healthPct` is a genuine simulation input (mortality, condition drift) and the chore bonus does move it when health is below 100 (`src/farmbench/engine/livestock-tick.ts:864-885`).

## What is broken or missing now

- **Litter condition is inert (SC-02).** `litterConditionPct` is only written by `manage_litter` and range-checked by `[[src/farmbench/engine/state/invariants-extra.ts]]` (`src/farmbench/engine/state/invariants-extra.ts:438-441`). It never decays at Night and is read by no production, health or welfare calculation. A perfect 100% and a neglected 0% are mechanically identical.
- **Brooder temperature is inert.** `check_brooder` writes `brooderTempC`, but the only helper that would consume it, `[[src/farmbench/engine/livestock-ration.ts#brooderHealthNote]]` (`src/farmbench/engine/livestock-ration.ts:527-553`), has no callers anywhere in `src/`. The seed-1 value of 33 C never affects chick health, piling or panting outcomes.
- **Hoof/parasite/walk stamps feed only the alert layer.** `speciesChoreAlerts` reads the timestamps to decide staleness (`src/farmbench/engine/species-husbandry.ts:215-248`); nothing else consumes them. `parasite_check` does not reduce a FEC/worm burden, and `hoof_check` does not change lameness or gain; those effects live in other systems (`herd-health-programme`, `routine-husbandry`) that the chore does not call.
- **Health benefits are cosmetic under good care.** With feed and water supplied the herd sits at 100, so the +1/+2/+3 bumps are discarded by the `Math.min(100, ...)` cap; with no feed/water the seed-1 herd loses ~18/day, so a +3 check is negligible. Probe: health 100 → 82 → 64 → 46 over three unfed days despite a parasite check being available.
- **There is no species-chore night pass.** `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]` advances reproduction, hatchery, layer program, predation, work windows, herd work and others (`src/farmbench/engine/labor-system.ts:535-556`) but has no species-chore step, so no litter decay and no overdue-chore consequence exists.

## Fixes

1. Add an `advanceSpeciesChoresNight` step to `[[src/farmbench/engine/labor-system.ts#runNightDomainPasses]]` that decays `litterConditionPct` (e.g. -4/day) and feeds low litter into `adjustedHealthPct` in `[[src/farmbench/engine/livestock-tick.ts]]`, giving `manage_litter` a live purpose.
2. Wire `brooderTempC` into the chick-health path by calling `[[src/farmbench/engine/livestock-ration.ts#brooderHealthNote]]` from the layer/hatchery night pass, or delete the dead helper and stop advertising a brooder effect.
3. Have `hoof_check` and `parasite_check` call the existing lameness/anthelmintic seams (`routine-husbandry` / `herd-health-programme` / `drenchEfficacy`) so the stamps change real risk, not just alert text.
4. Apply the `healthDelta` as a temporary buff above a declining baseline (or as a multiplier on the nightly penalty) rather than a hard-capped +n that vanishes at 100.
