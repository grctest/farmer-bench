# Stage 7 — Profit

See [README.md](README.md). This stage asks whether a fixed-seed 365-day year makes swath placement consequential so field location changes the bottom line.

## What works

- The canonical 365-day, four-phase clock (1460 ticks; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts`) and dual-basis scoring (`src/farmbench/engine/scoring.ts#scoreFarmRun`) are intact. [[lat.md/simulation#Phase clock]]
- The reference year is now profitable on seeds 2 and 3 (+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents) in `docs/reference/scripted-year-baseline.json`; the published `profitable` flags are checked against recomputed profit by `scripts/check-reference-year.ts`. The prior audit's blanket ~$50k loss on all three seeds is resolved.
- A `compound_disaster_year` driver/scenario exists (`src/farmbench/runner/lifecycle-drivers.ts:200-205`, `src/farmbench/runner/scenario-library.ts:169-174`) with a hail/wind/replant campaign, and compound disasters are now wired at `src/farmbench/engine/events.ts:317`.

## What is broken / missing for an agent

1. **Field location cannot change profit** while the regional floor at `agronomy.ts:962` is present: every field takes the same intensity and the same kill, so a swath-aware agent and a uniform-storm agent get the same NAV.
2. **No swath counterfactual.** `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) covers `structure_condition, soil_fertility, compaction_stone, standing, honey_grade` — no hail/swath lens. There is no published shifted-swath vs control score band.
3. Hail annual probability is 0.08 (`src/farmbench/catalog/data/events/events.json`) and a full seed-1 dispatcher run could not be re-executed here (injected `EIO` on `bun` reads of `src/**`), so event firing on the scored year is source-verified but not runtime-confirmed.

## How to fix

- Fix [stage-3](stage-3-per-field-intensity.md) first.
- Add a `hail_swath_response` driver/scenario that (a) replants only the hardest-hit fields and (b) shifts planting away from the seeded swath, and publish a NAV band; assert `NAV(swath-aware) > NAV(uniform-blind)` on a seed where the event fires.
- Publish a field-level hail counterfactual in `lifecycle-drivers-environmental.ts` (two identical fields, one in-band) and verify with a seeded year probe once the injected `EIO` clears.
