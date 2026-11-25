# Stage 2 — Work-window assessment

**Prompt requirement:** does smoke actually flag a day as restricted via `workWindowForDay`, `assessWorkWindow`, `SMOKE_RESTRICT_INDEX`?

## What works

- `SMOKE_RESTRICT_INDEX = 55` (`src/farmbench/engine/work-windows.ts:14`). `workWindowForDay` draws `smokeIndex = round(uniform(seed,'weather.ops',day,coord,0)*100)` and a lightning flag on the isolated `weather.ops` stream (`:49-77`). A read-only seed-1 probe over 365 days yields 182 days ≥55, 251 days ≥35, range 0–100, mean 52 — smoke restrictions are very reachable.
- `assessWorkWindow` sets `smokeStatus = closed` at ≥55, `marginal` at ≥35, else `open`, and assigns codes `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` / `TRAFFICABILITY` with an enabling tool (`work-windows.ts:121-176`). `workWindowGate` returns a canonical code to work-order owners (`:178-201`).
- The seam is enabled automatically by `createClimateSystem` unless `options.workWindows === false` (`src/farmbench/engine/weather.ts:944-980`), and the Night pass caches the upcoming day (`work-windows.ts:104-119`), so morning reads see the right day.
- `workWindowGate` is consumed for spray orders (`src/farmbench/tools/registry-work-orders.ts:218`), so smoke actually restricts fieldwork, not just reporting.

## What is broken / missing for an AI agent

- With 182/365 restricted days on seed 1, the work-window is closed about half the year from an exogenous draw; there is no agent lever to change the smokeIndex, so "curtail work during smoke" is mostly a forced schedule rather than a decision.
- The smokeIndex is a uniform random draw unrelated to any cataloged wildfire event or season (no month/season weighting), so smoke days are not tied to a plausible fire regime; the agent cannot forecast them beyond the seam's one-day cache.
- `workWindowGate` blocks work-order spray/harvest but bees continue to accumulate taint regardless of whether the agent performs outdoor work (stage 4), so the gate does not protect the apiary.

## How to fix

1. Tie smoke draw to a cataloged wildfire/smoke event regime (stage 5) so the index has seasonal structure and a forecast signal.
2. Make apiary taint depend on agent-visible decisions (e.g. whether supers are covered/harvested before a smoke day) rather than the raw daily index.
3. Publish a multi-day smoke outlook so the agent can plan harvest around restricted days.
