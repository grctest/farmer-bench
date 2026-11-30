# Stage 2 — Window computation

**Verdict: Functional, real seeded verdict.**

## Design intent

`lat.md/weather.md#Work windows` expects a consolidated per-day verdict derived from weather flags, not a static label.

## What works

- [source-verified] `workWindowForDay(seed, yearIndex, day)` (`engine/work-windows.ts:52-79`) draws smoke from the isolated `weather.ops` stream via `uniform` and lightning via `bernoulli` at `LIGHTNING_BASE_PROBABILITY = 0.06` (`:16`), doubled on days 120–260; smoke closes at `SMOKE_RESTRICT_INDEX = 55` (`:14`), marginal from 35.
- [runtime-probed] Seed 1 year 0: 182/365 days have smokeIndex >= 55 and 24 lightning days — the gate is live and frequent, not a label.
- [source-verified] `enableWorkWindows` (`:85-99`) seeds the seam with the run seed; the seam is canonically optional, so absent = neutral reads rather than a crash.

## What is broken or missing for the agent

- None at the computation layer; [source-verified] harvest is now assessed separately from spray with its own trafficability code (`work-windows.ts:156-182`) — the stale M5 finding is resolved.

## How to fix

- No fix required. Keep the `weather.ops` stream isolated from settlement weather.

## Renewal (current source)

Stage is fully functional: `workWindowForDay` (`work-windows.ts:52-79`) draws seeded smoke/lightning from the isolated `weather.ops` stream, and harvest is assessed separately with its own trafficability code (`work-windows.ts:156-182`). The former M5 finding is resolved.
