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

## Enhancement pass

Re-verified against current source (read/grep only, no runtime):

- `src/farmbench/engine/work-windows.ts` in full: constants `:13-18`, `workWindowForDay`
  `:94-121`, `enableWorkWindows` `:127-141`, `advanceWorkWindowNight` `:148-186`,
  `assessWorkWindow` `:189-297`, `workWindowGate` `:304-329`,
  `workWindowOperationForOrder`/`workWindowGateForOrder` `:331-354`, `workWindowAlerts`
  `:374-408`.
- Consumers: `src/farmbench/engine/scheduler/index.ts:564-594` (observed conditions),
  `:607-619` (dispatch gate), `:1636-1670` and `:1740-1770` (resume), `src/farmbench/engine/scheduler/carry-over.ts:640-697`,
  `src/farmbench/engine/labor-system.ts:505-509` (Night cache), `:543-547` (night-work gate),
  `src/farmbench/tools/registry/work-windows.ts:42-59`,
  `src/farmbench/tools/registry-work-orders.ts:653-669`,
  `src/farmbench/tools/registry/field-work.ts:170-202`,
  `src/farmbench/engine/observe-views.ts:3417-3418`.
- RNG streams: `src/farmbench/core/rng.ts:96-104` (`uniform`), `:307-322`
  (`bernoulli` uses the `${stream}/bernoulli` sub-stream, so smoke and lightning are
  independent draws - checked and not a defect).
- Event bump: `src/farmbench/engine/events.ts:995-1010`.
- Design docs: `lat.md/weather.md` (Work windows), `lat.md/environmental-systems.md` via
  scoped grep.

Queries used (grep tool, scoped to `src/farmbench` or `lat.md`): `workWindowGateForOrder`,
`enableWorkWindows`, `strictResumeObservedEnabled`, `workWindowForDay`, `smokeIndex`,
`restartResume`-adjacent reads of `carry-over.ts:620-709`, `workWindow|smoke|lightning` in
`lat.md/weather.md`.

What could not be re-verified: the realized 365-day P&L difference and the exact annual share of
smoke-closed days under a fixed seed (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary: all material enhancement claims source-verified with file:line; no
committed-artifact, runtime-probed or historical claims added.
