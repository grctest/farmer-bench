# Stage 2 — Window computation: is the verdict a real consolidated per-day decision?

Purpose: establish that the work window is derived from seeded weather flags each day, not a static label. **Verdict: fully live and deterministic.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:51-55 states that `workWindowForDay` derives flags on the isolated `weather.ops` stream and `assessWorkWindow` combines smoke, lightning and trafficability into spray/harvest/outdoor statuses. `lat.md/weather.md#Weather and climate#Seed and rate authority`:43 covers the seed authority.

## Source verification

- `work-windows.ts:50-77` uses `rngPhaseCoordinate(yearIndex, 'work-window', 'day', day)` and separate `uniform`/`bernoulli` draws on stream `weather.ops` for smoke and lightning `[source-verified]`.
- `work-windows.ts:14` `SMOKE_RESTRICT_INDEX = 55` (closed at ≥55, marginal from 35 at `:129-134`); `work-windows.ts:16` `LIGHTNING_BASE_PROBABILITY = 0.06`, doubled on days 120–260 and 0.4× otherwise (`:62-69`) `[source-verified]`.
- `work-windows.ts:136-175` folds lightning, smoke and an optional `trafficable` flag into per-operation `status`, `reasons`, `code` and `enablingTool` `[source-verified]`.
- `work-windows.ts:183-201` `workWindowGate` returns the canonical code plus cached day and restart delay for work-order owners `[source-verified]`.

## What works

The verdict is genuinely per-day, seeded and consolidated: smoke and lightning are independent draws that combine into three operation-specific assessments with canonical codes and enabling tools. There is no hard-coded "closed all season" label.

## What is broken or missing for an AI agent

- **M5:** inside `assessWorkWindow`, `harvest` is literally the same object as `spray` (`work-windows.ts:154-156`) and neither spray nor harvest checks `trafficable`; only `outdoor` does (`:141-147`). A field-level closure can be missing from two of the three verdicts `[source-verified]`.
- **M4:** the observation headline passes a farm-wide `.some(field => field.trafficable)` (`observe-views.ts:1465-1468`), collapsing per-field truth `[source-verified]`.

## How to fix

Give `harvest` and `spray` their own trafficability checks with code `TRAFFICABILITY` and `enablingTool: 'install_tile'`; publish per-field verdicts in `projectWeatherView`. See `findings-and-fixes.md` M5, M4.

## Evidence

All statements `[source-verified]` from the cited symbols. No `[runtime-probed]` evidence.
