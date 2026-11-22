# Stage 2 — Fly pressure

Hot months must produce fly-strike pressure, and the agent must be able to prevent it. This is the one husbandry lever that is genuinely bidirectional: the hot-month signal reaches the penalty, and the fly-control tool writes the exact window id the penalty checks. The weaknesses are that the relief is invisible in observation, the small mortality contribution is rounded away for ordinary herds, and the documented 90-day treatment window is unused.

## What works

- `dailyWeather` generates summer `tMaxC` from `MONTHLY_NORMALS` (June 28, July 30, August 29 °C; `src/farmbench/engine/weather.ts:72-89,103-148`), so `flySeason: weather.tMaxC >= 27` (`src/farmbench/engine/livestock-husbandry.ts:217`) fires in June–August (earlier under a `heat` regime, +4 °C at `weather.ts:630-635`).
- `programmePenalties` (`src/farmbench/engine/livestock-husbandry.ts:458-514`) applies a strike penalty when `flySeason && flyWindowId !== currentFlyWindowId` (`:476-487`): sheep unshorn 0.4/day health + 0.001 mortality, sheep shorn 0.15 + 0, other species 0.2 + 0.0004. It also emits `fly control not set for the season: strike and stress`. [[lat.md/livestock-systems#Welfare and husbandry]]
- `manage_livestock action=fly_control` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:228-269`) charges `max(500, head*50)` cents and writes `flyControlWindowId = FLY-${yearIndex}-summer`. `herdDiscipline` builds `currentFlyWindowId = FLY-${yearIndex}-${tMaxC>=27?'summer':'off'}` (`livestock-husbandry.ts:204`), so one paid treatment in a year cancels the strike penalty for that whole summer. This is real state mutation that changes a penalty.
- The handler is reached from `manage_livestock` via `manageLivestockHusbandry` → `handleParasiteActions` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:64-90`), and `action`/`herd_id` are in the generated schema keys (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`). [[lat.md/tool-plumbing#Livestock tools]]

## What is broken or missing for an AI agent

- **No observation of fly pressure.** `buildObservation` has no fly alert (`src/farmbench/engine/observe.ts:940-969`); the agent learns about strike only through a nightly `HUSBANDRY_DISCIPLINE` notice or by polling `manage_livestock programme_status`. There is no `enablingTool` pointing at `fly_control`.
- **Mortality is rounded away.** `dMortality = discipline.mortalityRate / 4` at night (`src/farmbench/engine/livestock-tick.ts:365`), then `updateLivestock` uses `Math.floor(head * effectiveMortalityRate)` for a non-starved herd (`src/farmbench/engine/livestock.ts:234-236`). For a 50-head flock, 0.001/4 = 0.00025 → 0.0125 head → floored to 0 every night. The strike mortality term never removes an animal.
- **Health consequence is neutralised** by `+0.25`/tick recovery (`src/farmbench/engine/livestock.ts:247-249`), see stage 6.
- **`FLY_WINDOW_DAYS = 90` is dead code** (`src/farmbench/engine/livestock-husbandry.ts:440`): no caller. The live gate is a whole-year string id, so a single summer payment is effectively permanent for the year — inconsistent with the published 90-day window.
- Shear relief reduces the sheep strike term from 0.4 to 0.15 (`livestock-husbandry.ts:479-486`), but this is not published anywhere the agent can read before acting.

## How to fix

- Add a `flyPressure` observation field and a `flyAlerts()` source with `enablingTool: 'manage_livestock'` and arguments `{action:'fly_control', herdId}` (`observe.ts:193-210,940-969`).
- Replace the whole-year window id with a day-stamped record (`flyControlDay`) and actually use `FLY_WINDOW_DAYS` in the gate (`livestock-husbandry.ts:204,440,476`), so prevention expires and repeated treatments become a real decision.
- Accumulate fractional mortality across nights in a bounded seam and floor only on release, or use a seeded Bernoulli draw, so a 0.00025/night rate can eventually kill a head in a typical flock instead of always rounding to zero.
- Keep the shear-strike credit but publish `shearReliefActive` and the reduced strike term in the same observation field.

## Evidence

Source-verified: `weather.ts:72-89,103-148,624-635`; `livestock-husbandry.ts:204,217,440,458-514`; `registry-livestock-parasites.ts:228-269`; `registry-livestock-husbandry.ts:64-90`; `livestock-tick.ts:365`; `livestock.ts:234-236,247-249`; `observe.ts:193-210,940-969`; `input-schema-fallbacks.ts:115-237`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.
