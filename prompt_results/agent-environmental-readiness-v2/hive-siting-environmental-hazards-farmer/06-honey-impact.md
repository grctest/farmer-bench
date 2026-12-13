# Stage 6 - Honey impact

Question: do siting hazards reduce colony strength, honey gain and saleable honey?

Evidence class: source-verified. Runtime: not re-probed.

## The chain in source

1. **Hazard factor** from the seam site kind: `src/farmbench/engine/bees.ts:1257-1259` (`sitingHazard = siting?.hazardFactor ?? (spray_adjacent ? 0.15 * driftExposure : 0)`).
2. **Nectar flow** scaled by `(1 - sitingHazard)`: `src/farmbench/engine/bees.ts:1308-1318`.
3. **Forage weather** scaled by `(1 - sitingHazard)`: `src/farmbench/engine/bees.ts:1328`.
4. **Health** reduced by `colonyHealthPerDay / 4` each tick: `src/farmbench/engine/bees.ts:1355-1369`.
5. **Herd health** reduced by `herdHealthPerDay / 4` (every herd with head > 0): `src/farmbench/engine/bees.ts:1368-1369,1950-1966`.
6. **Persisted** as `sitingHazardFactor` / `driftExposureFactor`: `src/farmbench/engine/bees.ts:1528-1529`.
7. **Hive value** scaled by `(1 - sitingHazard)`: `src/farmbench/engine/bees.ts:1543-1547`.
8. **Honey to saleable lot:** `harvestApiaryHoney` converts live colony honey to lb, applies extraction/storage capacity (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:60-235`; `harvestCapacity` at `src/farmbench/engine/apiary-quality.ts:913-945`) and stamps withdrawal holds.
9. **Grade:** `honeyGradeFromHiveState` penalises floral purity by 0.2 per health point below 70 (`src/farmbench/engine/apiary-quality.ts:691-709`), so a long hazard exposure can downgrade honey as health falls.
10. **NAV:** colony `valueCents` is summed into apiary NAV (`src/farmbench/engine/scoring.ts:839-842`) and honey grade is a signed book adjustment (`src/farmbench/engine/scoring.ts:696-702`).

## What works

- The hazard is consequential and multiplicative, not a notice: honey gain, forage, health and hive value all move (`bees-w7-environmental.test.ts:216-231` pins honey below a yard site and a positive hazard factor).
- `updateColony` (`src/farmbench/engine/bees.ts:428-457`) compounds the reduced nectar into lower honey, and the reduced health into lower population value and worse grade.
- A hazardous colony is priced into NAV through `valueCents`, so the hazard is not purely cosmetic.

## What is broken or missing

1. **No mortality term.** The hazard cuts flow and health but never raises `mortalityRate` or removes the colony (`src/farmbench/engine/bees.ts:1319-1327` only varies mite growth and the base mortality). Even the worst site is a bounded debuff - the lens name "lethal" is stronger than the mechanic (HS-06).
2. **Applied unconditionally.** Every tick for the seam's lifetime, regardless of whether the site is in use, the grazing season, or whether the colony is rented for pollination (rented colonies still pay the health cost; only nectar is zeroed, `bees.ts:1311`).
3. **The herd debit is farm-wide.** `state.livestock.map` applies the per-tick debit to every herd with head > 0 (`bees.ts:1950-1966`), not the herd on the stock route.
4. **Grade impact is indirect and late.** Only through health below 70 (`apiary-quality.ts:702`); the hazard factor itself does not touch grade or price multiplier.
5. **The notice is duplicated and mislabelled.** The hazard notice is appended every tick with the same id (4 copies per day): `src/farmbench/engine/bees.ts:1371-1384`; and `SITING_SPRAYER_ROUTE` is reported as `HIVE_STOCK_HAZARD` (lines 1378-1381) (HS-11).

## Fixes

- Add a mortality/exposure term for extreme hazards (e.g. queen loss or population mortality proportional to `max(0, hazardFactor - 0.2)`), or rename the hazard in docs so it is not read as lethal.
- Gate the health debit on occupancy and season and scope `herdHealthPerDay` to the herd whose paddock is the route.
- Use `uniqueNoticeId('NOTICE-HIVE-...', state.notices)` or emit once per day, and add a `HIVE_SPRAYER_HAZARD` code for the sprayer branch.
- Consider feeding `hazardFactor` into the sale price or grade (it already reduces quantity and hive value).
