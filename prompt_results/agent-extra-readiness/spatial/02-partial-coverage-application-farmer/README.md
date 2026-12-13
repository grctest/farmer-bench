# Partial-coverage application farmer audit

Lens: half-field applications burn locally, spread pests and respect buffers, across the public tool surface and a 365-day season.

**Verdict: NOT READY** (3 High, 3 Medium, 3 Low)

Evidence policy: source-only audit. No dispatcher probe, app run, full test suite or live model provider was used, per `_rerun/RULES.md`. Every finding cites a file/symbol pair and its live-caller chain; runtime behavior is marked **not re-probed**.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation: coverage masks, zone acreage, setback geometry |
| [stage-2-coverage-truth.md](stage-2-coverage-truth.md) | Is the worked mask carried into the application? |
| [stage-3-local-nutrient-deposit.md](stage-3-local-nutrient-deposit.md) | Half-field doubled-rate fertilizer deposit and burn |
| [stage-4-manure-and-buffers.md](stage-4-manure-and-buffers.md) | Manure partial coverage and setbacks |
| [stage-5-spray-damage-and-pests.md](stage-5-spray-damage-and-pests.md) | Local spray damage and pest spillover |
| [stage-6-weather-coupling.md](stage-6-weather-coupling.md) | Wind, drift and hail coupling to a local spray |
| [stage-7-live-callers.md](stage-7-live-callers.md) | Live callers of the four deposit helpers |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Fixed-seed evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Method and coverage limits |

## Core reading

- `lat.md/spatial-internals.md#Cell nutrient and spray health`, `#Coverage masks`
- `lat.md/weather.md#Field weather`
- `lat.md/scheduler.md#Coverage and zones`, `#Coverage encoding and zone commits`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts`
- `src/farmbench/engine/spatial/coverage.ts`
- `src/farmbench/engine/crop-zone-commit.ts`

## Headline

Zones touched by a partial pass do receive the (rate-capped) deposit and unworked zones are left alone, and pest spillover between zones is live. But the coverage mask never reaches the application, buffer masking has no caller, and neither the deposited nutrients nor the spray damage feed the grid quality/settlement path, so a half-field application has no observable local burn or NAV consequence.
