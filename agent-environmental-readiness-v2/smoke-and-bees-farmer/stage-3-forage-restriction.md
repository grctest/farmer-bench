# Stage 3 — Forage restriction

**Prompt requirement:** does a smoke work-window flag reduce bee flight or `forageIndex` in the simulation?

## What works

- `createApiarySystem` reads `state.extendedSystems?.workWindow?.today.smokeIndex` (falling back to a wildfire event, stage 5) and passes it into `forageIndex` for both daily colony updates and pollination settlement (`src/farmbench/engine/bees.ts:778-782,939-947,1325-1333`). This closes the prior "smoke terminates in work gating with no bee effect" gap.
- `forageIndex` applies `smokeForageFactor(smokeIndex)` as a multiplier alongside temperature, wind, rain, frost, bloom and drought (`src/farmbench/engine/apiary-quality.ts:358-408`). `smokeForageFactor` is 1 at ≤35 and declines linearly to 0 at 100 (`:56-70`).
- The resulting `forageWeather` multiplies nectar gain through `updateColony` (`bees.ts:285-290,949-962`) and `feeFactor` via `forageScale = max(0.4, forage)` at settlement (`bees.ts:1334-1335`).
- `manage_bees forage` exposes the same `forageIndex` computation to the agent with the live seam smokeIndex (`registry-livestock-bees-actions.ts:1291-1372`), so the agent can observe the restriction at the hives.

## What is broken / missing for an AI agent

- Because `smokeIndex` averages ~52 on seed 1 and 182 days exceed 55, forage is suppressed on most days; the nectar season (days 60–240) overlaps many restricted days, so honey production is heavily reduced for every colony regardless of management.
- The forage multiplier is applied unconditionally to the colony; the agent cannot move hives away from smoke or time foraging around it. `manage_bees forage` is an advisory read only (`code: 'OK'`, no state change).
- `forageScale` has a 0.4 floor at settlement (`bees.ts:1334`), so pollination revenue retains at least 40% of the fee even on fully grounded-forage days; the model does not fully price "no flight".

## How to fix

1. Add a smoke-aware placement lever (e.g. `manage_bees reposition` to a low-smoke site) or a `cover_supers` action that reduces forage/taint exposure, so the agent can act on the signal.
2. Publish a per-day `forageLossPct` in `ApiaryObservation` so the agent sees the realized nectar penalty.
3. Consider removing/lowering the 0.4 fee floor when forage is grounded so restriction is fully consequential.
