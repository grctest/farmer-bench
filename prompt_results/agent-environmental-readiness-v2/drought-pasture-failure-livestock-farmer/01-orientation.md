# Stage 1 — Orientation

## Scope

Can the agent see a drought coming, and read the herd's water demand, pasture state and feed/water reserve cover before mortality?

## What the design says

- `lat.md/events-markets.md` (Events): `createEventSystem` posts nightly `EVENT_WATCH` / `EVENT_WARNING` notices with days-to-onset and an enabling tool derived from affected systems.
- `lat.md/nutrient-herd-detail.md` (Reserves and mortality): `reserveQualityReport` is the agent-facing roll-up; observation must agree with the loss it predicts.
- `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`: drought flags, water demand and aid tools surface with enabling tools.

## What the code does

- Declaration watch: `src/farmbench/engine/events.ts#stagedEventNotices` stages `EVENT_WATCH` / `EVENT_WARNING` notices with `daysUntilOnset` and `enablingTool`; `eventEnablingTool` maps the drought's affected system `livestock` to `get_herd_status`. Drought is `affected_systems: ['agronomy', 'livestock']` in `src/farmbench/catalog/data/events/events.json`.
- Event readout: `get_events` returns per-event `stage` via `eventStage`, and `get_events_summary` returns stage, magnitude and affected systems (`src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`).
- Herd readout: `buildObservation` projects `droughtForageFactor` from `droughtActiveForState` (`src/farmbench/engine/observe.ts`, ~line 6247) and `coverDaysRemaining` from `forageCoverDays(state)`; herd `nutrition` carries `feedDaysRemaining`, `waterDaysRemaining`, `waterShare`, `thirstTier` (`src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`).
- Paddock/pasture readout: `observe-views.ts` publishes pads with `forageKgHa` and `coverDaysRemaining`.
- `get_herd_status` returns `reserves` (from `reserveQualityReport`), `waterReserveL`, `care`, and alerts.

## Probe evidence

- With an event-declared drought active, `get_observation` returns `herds[0].droughtForageFactor = 0.1` (correct).
- With the same state, `get_herd_status` returns `droughtForageFactor = 1` (see Stage 2 finding F2).

## What works

- A future drought produces `EVENT_WATCH` → `EVENT_WARNING` notices with days-to-onset and an enabling tool; the agent can also read stage/magnitude via `get_events_summary`.
- Observation exposes drought forage factor, reserve cover days, water reserve litres, water quality and feed/water alerts.
- Feed/water reserve state and paddock forage are visible through the public tool surface.

## What is broken or missing

1. **Water demand is not published as a drought-adjusted number.** Observation `nutrition.waterShare` / `thirstTier` and `get_herd_status` `reserves.waterDaysRemaining` use the base daily need (`DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD` / catalog `daily_water_l_per_head`) with no 1.5x drought factor, so cover days are overstated by 1.5x during drought. The `STOCK_WATER_FROZEN` notice threshold similarly ignores the multiplier. (F3)
2. **`get_herd_status` reports the wrong drought factor.** `src/farmbench/tools/registry/foundation.ts#get_herd_status` computes `droughtForageFactor` from `state.climate?.regime?.kind === 'drought'` only, ignoring an active drought event, so the herd status card disagrees with `get_observation` and the actual tick. (F2)
3. **`severe_drought` is invisible to the mechanics.** It is declared in the catalog and reported as an active livestock event, but `droughtActiveForState` ignores it, so the observation shows `droughtForageFactor = 1` and no water multiplier while the agent believes a drought is active. (F1)

## Fixes

- `src/farmbench/tools/registry/foundation.ts#get_herd_status`: replace the regime-only argument with `droughtActiveForState(state, state.clock)` (and publish the multiplier/value used).
- `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` and `src/farmbench/tools/registry/foundation.ts#get_herd_status`: pass a drought-adjusted daily water need into `reserveQualityReport` (e.g. multiply `dailyWaterL` by `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` when `droughtActiveForState` is true), and publish a `droughtWaterNeedMultiplier` field next to `droughtForageFactor`.
- `src/farmbench/engine/events.ts#droughtActiveForState` / `water-rights.ts#droughtSeverityForState`: accept the full drought event id set so orientation and mechanics agree (see F1).

## Status

- Evidence class: `source-verified` + `runtime-probed` (fixed-seed probes)
- Outcome: partial — orientation is visible, but drought water demand and one drought type are misreported.
