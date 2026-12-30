# 02 — Fly pressure

> Stage 2: `programmePenalties`, hot months and fly-strike penalties.

## Design intent (docs)

- Fly strike begins at `FLY_SEASON_MIN_TEMP_C` (27 °C); `FLY_WINDOW_DAYS` is 90 days: `lat.md/livestock-systems.md` §Welfare and husbandry.
- Fly control before summer strike is part of the parasite programme: `src/farmbench/engine/livestock-husbandry.ts#programmePenalties` (anchored from `lat.md/livestock-systems.md` §Welfare and husbandry).
- Patrol: `manage_livestock action=fly_control` writes `flyControlWindowId`/`flyControlDay`.

## What the code does (source-verified)

- `src/farmbench/engine/livestock-husbandry.ts#isFlySeason` (`tMaxC >= 27`), `#flyWindowId` (`FLY-<year>-summer|off`), `#FLY_WINDOW_DAYS = 90`.
- `#herdDiscipline` reads the day's weather through `weatherForRunDay` and passes `flySeason: isFlySeason(weather.tMaxC)` and `currentFlyWindowId` to `#programmePenalties`.
- `#programmePenalties` fly block (line ~886):
  - fires when `programmeActive && flySeason && flyWindowId !== currentFlyWindowId && !flyControlFresh`;
  - `WELFARE_SPECIES_BANDS` → sheep health penalty `0.4`, mortality `0.001`; cattle `0.2`/`0.0004`;
  - a recently shorn sheep (`shornSheep`) gets `0.15` health and `0` mortality.
- `programmeActive` in `#herdDiscipline` (line 377) is true only when the programme has one of `lastFecYearIndex`, `fecEpg`, `drenchPlanId`, `flyControlWindowId`, `flyControlDay` — **footbath-only fields do not count**.
- `manage_livestock action=fly_control` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts` line ~251) costs `max(500, head * 50)` cents and writes `flyControlWindowId` + `flyControlDay`.
- Observation `flyRiskBand` (`observe-views.ts` ~6596) is `off` off-season, `managed` if `clock.day - flyControlDay < 90`, else `high`.

## Runtime probe (seed 1, current tree)

- Fly season: 112 days, day 81 → day 214.
- `fly_control` on a 40-head sheep herd: cost 2,000c; data `flyControlWindowId: FLY-0-summer`, `flyControlDay: 81`, `validThroughDay: 183`; observation flips to `managed`.
- `herdDiscipline` on a fly day (day 81), unmanaged 40-head sheep:
  - unshorn: `healthPenalty: 0.65` (0.4 fly + 0.15 FEC + 0.1 housing), `mortalityRate: 0.001`, notices include "fly control not set for the season: strike and stress";
  - shorn only (`care.lastShearDay` set): `healthPenalty: 0.4`, `mortalityRate: 0`, notice "shorn fleece off: strike habitat down, pressure eased";
  - fly-controlled: `healthPenalty: 0.25` (FEC + housing only), `mortalityRate: 0`.
- **Footbath-only bug (F1):** after `dip_footbath` (which writes `parasiteProgramme {lastFootbathYearIndex, lastFootbathDay}` only), the same day's `herdDiscipline` returned `healthPenalty: 0`, `mortalityRate: 0`, `notices: []` — the fly-strike hazard and its enabling notice were fully suppressed.

## What works

- Hot-month detection, window tracking, costs and state mutation all work.
- Shorn sheep receive a measured reduction (0.4 → 0.15 health, 0.001 → 0 mortality), so shearing is a real fly-pressure lever.
- The observation publishes `high` before the Night tick and `managed` after `fly_control`.
- A rotating 90-day window is enforced via `flyControlFresh` and `currentFlyWindowId`.

## What is broken or missing for an agent

- **F1 (High):** `dip_footbath` / `manage_livestock action=footbath` create a `parasiteProgramme` that bypasses the entire fly block. Because `herdDiscipline` takes the `if (programme !== undefined)` branch (not the `else if (unmanagedFlySeason)` branch), the agent also loses the "fly season with no parasite programme: call manage_livestock action=fly_control" notice. A flock that gets one wet-weather footbath stops receiving fly-strike pressure and advice for the rest of the year.
- **F2 (High):** the nightly fly penalty is almost cancelled by the engine's recovery loop. On non-night ticks `dHealth = 0` (`livestock-tick.ts` line ~948) so `updateLivestock` adds `+0.25` per tick × 3 ticks = `+0.75/day` (`livestock.ts#updateLivestock` line ~300); a 0.65/night fly penalty leaves ~0.4 health at year-end, and 0.9 on wet+fly days nets only −0.15. The controlled 365-day discipline model on seed 1 gave unmanaged unshorn: end health 100, condition 5, head 39 vs managed 40.
- **F8 (Medium):** applying `fly_control` alone sets `programmeActive = true`, which immediately levies the `no FEC-driven drench plan` (0.15) and `lice/mange housing check overdue` (0.1) penalties. Our probe after `fly_control` still showed 0.25/night. The agent is penalised for starting fly control without a full parasite programme; the tool description does not warn.
- **F10 (Low):** `flyRiskBand`'s `fresh` check subtracts day-of-year (`clock.day - controlDay`) rather than the absolute ordinal used by `programmePenalties` (`currentDay - flyControlDay`). With the shipped weather the fly window cannot span a year boundary inside 90 days, so it is latent, but it is a divergent authority in `observe-views.ts`.

## Fixes

- **F1:** in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, compute `programmeActive` without footbath-only fields (`lastFootbathYearIndex`, `lastFootbathDay`, `footbathRotationId`), and change the `else if (unmanagedFlySeason)` branch to also run whenever `!programmeActive` so the fly-control notice is still published. Alternatively in `#programmePenalties` drop the `programmeActive &&` guard on the fly block so a fly-season herd always pays the fly penalty unless `flyControlFresh`/window matches.
- **F2:** in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` pass the husbandry penalty to every tick (or scale the day-tick recovery by a fraction of the night deduction) so the per-day recovery cannot exceed the Night penalty. See [findings-and-fixes.md](findings-and-fixes.md) F2.
- **F8:** in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, gate the FEC and housing-check penalties on a programme that actually records a FEC/drench/housing stamp (`fecProgrammeActive`), not on `flyControlDay`.
- **F10:** in `src/farmbench/engine/observe-views.ts#projectHerdBlocks`, use `clockOrdinal - flyControlDay` with `clockOrdinal = clock.yearIndex * 365 + clock.day` to match `programmePenalties`.

