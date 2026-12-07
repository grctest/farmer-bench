# Verification - 18 smoke-lightning-work-window

## Fixed evidence setup

- Seed: 1 (prompt example)
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorised; no bash used)

## What was verified (source-verified)

- Seam default-enabled: `weather.ts:1281-1286` -> `enableWorkWindows`.
- Daily flags seeded: `work-windows.ts:94-121` (`uniform`/`bernoulli` on
  `weather.ops`).
- Smoke threshold and lightning base: `work-windows.ts:14-16`, `:106-113`,
  `:215`.
- Upcoming-day cache: `work-windows.ts:148-186`, called at
  `labor-system.ts:506-509`.
- Consolidated verdict: `work-windows.ts:189-297`.
- Gate for arbitrary orders: `work-windows.ts:331-354`; dispatch use at
  `scheduler/index.ts:607-619`, `:1636-1641`, `:1740-1745`.
- Resume hold and `resumeAfterTick`: `carry-over.ts:640-697`,
  `scheduler/index.ts:1642-1668`.
- Tool exposure: `tools/registry/work-windows.ts:18-65`.
- Observation alert tail: `observe-views.ts:3418`.
- Wildfire smoke event bump: `events.ts:730`, `:995-1010`.

## What could not be verified

- The realized 365-day P&L difference between respecting and ignoring work
  windows (needs a seeded dispatcher run).
- The exact annual share of smoke-closed days under a fixed seed (would need
  running the RNG; the ~45% figure follows from the uniform distribution, not a
  sampled run).

## Queries used (grep tool, not rg CLI)

- `workWindowForDay|advanceWorkWindowNight|assessWorkWindow|workWindowAlerts|SMOKE_RESTRICT_INDEX|LIGHTNING_BASE_PROBABILITY|workWindowGate|restartDelayHours`
- `enableWorkWindows|strictResumeObservedEnabled|workWindow`
- `WILDFIRE_SMOKE_INDEX|wildfire_smoke`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
