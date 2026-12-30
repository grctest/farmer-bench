# 04 — Shearing

> Stage 4: `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, and whether shearing actually delivers heat and fly relief.

## Design intent (docs)

- `shearingYield` and `shearReliefActive` credit wool and heat relief: `lat.md/livestock-systems.md` §Welfare and husbandry.
- `shearWool` takes an annual wool clip into a saleable lot and `husbandry_task shear` honours the same `woolLastShearYearIndex` gate: `lat.md/livestock-systems.md` §Routine procedures.
- Wool economics in `animal-enterprises.ts#WOOL_KG_PER_HEAD`/`WOOL_CENTS_PER_LB`; fleece grading via `woolGradeForHerd`/`fleeceConditionGrade`: `lat.md/livestock-systems.md` §Routine procedures, §Disposal compounding and pen recovery actions.

## What the code does (source-verified)

- `src/farmbench/engine/livestock-husbandry.ts`:
  - `WOOL_LB_PER_SHEEP_SHEARING = 8`; `shearingYield(head)`.
  - `SHEAR_HEAT_RELIEF_MONTHS = [6, 7, 8]`; `SHEAR_RELIEF_DAYS = 120`; `SHEAR_HEAT_RECOVERY_SHARE = 0.5` (declaration only — no runtime caller).
  - `shearReliefActive(herd, clockOrdinal)` is sheep-gated and reads `herd.care.lastShearYearIndex/Day`: true for `0 ≤ elapsed ≤ 120` days.
  - `fleeceConditionGrade` maps `min(health, fleece age)` to A/B/C.
  - `applyWoolClip` creates one `WOOL-<year>-<herd>` lot and sets `woolLastShearYearIndex`.
- Heat relief: `herdDiscipline` passes `shorn: speciesId === 'sheep' && shearReliefActive(...)` into `heatFactorForHerd` (`livestock-ration.ts`), which recovers `heatRecoveryShareFor('sheep')` = `SPECIES_HEAT_RECOVERY_SHARE.sheep` = 0.5 of the intake loss.
- Fly relief: `programmePenalties` uses `shornSheep` to cut the sheep fly penalty from 0.4 to 0.15 health and 0.001 to 0 mortality.
- Tools:
  - `shear_wool` (`src/farmbench/tools/registry/crop-animal-expansion.ts` order 148) → `animal-enterprises.ts#shearWool`: records the `shear` care task (`care.lastShear*`, which is what `shearReliefActive` reads) and creates the wool lot; no cash cost.
  - `husbandry_task` with `task: 'shear'` (`src/farmbench/tools/registry/animal-care.ts` order ~90) → costs 2,000c, records care, creates the wool lot, returns `heatRelief` based on `SHEAR_HEAT_RELIEF_MONTHS.includes(seasonalMonth(day))`.
  - `manage_livestock action=shear` is **not** in `MANAGE_LIVESTOCK_ACTIONS` and returns `VALIDATION_ERROR`.

## Runtime probe (seed 1, current tree)

- `shear_wool` on a 40-head sheep herd: `OK`, `quantityLb: 320`; `care.lastShearYearIndex: 0`, `care.lastShearDay: 81`; `shearReliefActive` immediately `true`.
- `husbandry_task {task: 'shear', herdId}`: `OK`, `woolLb: 320`, `costCents: 2000`, `heatRelief: false` (day 81 → `seasonalMonth` = 3, not in [6,7,8]).
- `manage_livestock {action: 'shear', herdId}`: `VALIDATION_ERROR {"action":"shear"}`.
- `fly` penalty with `shornSheep: true`: `0.15` health / `0` mortality vs `0.4` / `0.001` unshorn (probe of `herdDiscipline`).
- `wool` observation (day 81, after a day-78 shear): grade `A`, `daysSinceShear: 3`, `clipLb: 320`, `priceCentsPerLb: 113`, `clipValueCents: 36160`.

## What works

- Both reachable shear routes create a real, grade-priced wool lot and stamp `care.lastShear*`, so the 120-day heat/fly relief activates immediately.
- Shearing before the hot months measurably cuts the fly penalty (and mortality).
- The wool observation reports grade and `daysSinceShear`, and `fleeceConditionGrade` prevents a sick/matted flock from earning an A clip.
- `husbandry_task shear` double-credit guard (`woolLastShearYearIndex`) prevents a second clip in the same year.

## What is broken or missing for an agent

- **F6 (Medium):** `SHEAR_HEAT_RECOVERY_SHARE` is dead — only a unit test reads it; the live heat recovery uses `SPECIES_HEAT_RECOVERY_SHARE['sheep']`. Both are currently 0.5, so behaviour is right but the two authorities can drift. The prompt explicitly asked for `SHEAR_HEAT_RECOVERY_SHARE` to be verified.
- **F7 (Medium):** `husbandry_task shear`'s `heatRelief` advisory uses `seasonalMonth(day) = floor((day-1)/30.4)+1`, which assumes day 1 is January. The crop calendar starts March 1, so on the actual first hot days (day 81–152) it reports `heatRelief: false` even though `shearReliefActive` is active. The advisory contradicts the mechanic.
- **F9 (Low):** `manage_livestock action=shear` is dead code: `registry-livestock.ts` still has a `shear` scope branch (line 391) but the action is not in `MANAGE_LIVESTOCK_ACTIONS` and has no handler; the tool returns `VALIDATION_ERROR`.
- **Cost inconsistency (Low):** `shear_wool` is free; `husbandry_task shear` charges 2,000c. Both produce the same wool lot. An agent may be surprised by the price difference.
- `SHEAR_HEAT_RELIEF_MONTHS` is only an advisory; for `shearReliefActive` there is no month gate, so shearing in deep winter still yields 120 days of relief (intended by the day-window design, worth noting for agents).

## Fixes

- **F6:** in `src/farmbench/engine/livestock-ration.ts#heatRecoveryShareFor` use `SHEAR_HEAT_RECOVERY_SHARE` for `sheep` instead of duplicating the value (or delete the unused export and re-export `SPECIES_HEAT_RECOVERY_SHARE.sheep`).
- **F7:** in `src/farmbench/tools/registry/animal-care.ts`, replace `SHEAR_HEAT_RELIEF_MONTHS.includes(seasonalMonth(state.clock.day))` with `shearReliefActive(herd, state.clock.yearIndex * 365 + state.clock.day)` (or derive the months from `calendarDateFromRunDay`).
- **F9:** delete the `'shear'` branch at `src/farmbench/tools/livestock/registry-livestock.ts:391` or add `'shear'` to `MANAGE_LIVESTOCK_ACTIONS` and route it to `manageLivestockHusbandry`; `lat.md` should name only the live routes (`shear_wool`, `husbandry_task`).
- Align the `shear_wool` / `husbandry_task shear` fee (both should charge the same published cost or document the difference).

