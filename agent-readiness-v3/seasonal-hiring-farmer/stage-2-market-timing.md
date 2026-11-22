# Stage 2 — Market timing (pool size, surge, candidate skill)

## Intended behavior

Depth and price should move with the season: larger, better pools off-peak and tight, expensive pools in planting/harvest/calving crunches. Intent is in `lat.md/machinery-labor.md#Hiring, morale, and comp`: `hireMarketPoolSize` (12–16 off-peak, 6–9 peak), `hireSurgeMultiplier` (+25–40% in crunch windows), `hireMarketCandidate` (worse hands linger in crunches), and `hiringCostCents`/`hireMarketWageAskCents` (peak costs more for worse hands).

## What works now

- All primitives are implemented and seeded: `hireMarketPoolSize` (`src/farmbench/engine/labour-management.ts:570-604`), `hireSurgeMultiplier`/`HIRE_SURGE_MULTIPLIERS` (`:519-567`), `hireMarketCandidate` (`:668-721`), `hiringCostCents` and `hireMarketWageAskCents` (`:628-661`). Draws are addressed by seed, stream `labor.market`, week index and slot, so replays are stable.
- `get_hire_market` and `hire_worker` reach them: probe for seed 1, week 0 showed `normal` pool 12 / wage 2070c, `planting` pool 9 / wage 2935c, `harvest` pool 7 / wage 2894c, with candidate skill ranging 0.32–1.04 across phases. Passing `index` to `hire_worker` without an explicit `skill` binds the candidate's skill, reliability and wage ask (`src/farmbench/tools/registry/labor.ts:120-141,186-196,286-299`).
- The hiring cost posts a real ledger line and reduces cash: probe `hire_worker` with `seasonPhase: 'normal'` charged 5000c; the result carries `surgeMultiplier`, `marketPoolSize`, `marketSkill`/`marketReliabilityScore` (`:323-380`).

## What is broken or missing now

- **SH-1 (High): market phase is caller-supplied, never derived from the calendar.** `seasonPhase` is read only from the tool args with default `'normal'` (`src/farmbench/tools/registry/labor.ts:104-107` for `hire_worker`, `:504-508` for `get_hire_market`). No code maps `state.clock.day` to a market phase; the week index is derived (`:119`, `:520`), but the surge/depth band is not. An agent that simply hires in harvest week without passing `seasonPhase: 'harvest'` always sees the 12–16 off-peak pool and pays the $50 base — so "hire ahead of peaks / avoid the crunch" is opt-in via a magic string, not an emergent property of the season. The asymmetry is stark: the onboarding ramp *does* derive its peak phase from the calendar day via `onboardingPhaseForDay` (`src/farmbench/engine/task-assignments.ts:137-157`), so the worker is treated as a peak hire for ramp purposes while the market charges off-peak rates.

## Exact fixes

- SH-1: in `hire_worker` and `get_hire_market`, default `seasonPhase` from `onboardingPhaseForDay(state.clock.day)` (or a shared `marketPhaseForDay` in `src/farmbench/engine/labour-management.ts`) instead of `'normal'`, keeping an explicit caller value as an override; publish the derived `seasonPhase` and `isPeak` flag in `get_hire_market` data and in `Observation` so the agent can plan against the real calendar rather than guessing a token. Add a seed-1 regression asserting harvest-week `get_hire_market` returns a peak pool without passing `seasonPhase`.
