# Stage 4 - Condition and mortality

Goal: trace reserve quality, condition drift and daily mortality after hazard
exposure; verify persistence and observability before irreversible head loss.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Herd status and reserves tools |
| Reachable | Pass | Any fed herd |
| Executed | Pass | `conditionDrift` and `dailyMortality` called from the live tick (`livestock.ts:317`, `:182`) |
| Effective | Pass | Health, condition and feed/water sufficiency feed both helpers (`livestock-reserves.ts:138-190`, `:196-249`) |
| Observable/recoverable | Pass | Condition history and health reads |
| Settled/durable | Pass | Condition score and head persist |
| Repeatable/economical | Partial | Hazard mortality is a rate term, not immediate loss |

## Trace

- `conditionDrift` (`livestock-reserves.ts:138`) adjusts a 0.02 base by
  deficiency, feed/water shortfall, thermal, disease and health.
- `dailyMortality` (`:196`) adds starvation/thirst/condition/thermal/
  crowding/disease/age terms to a 0.0002 base, returning an expected rate and
  integer head loss.
- Callers: `src/farmbench/engine/livestock.ts:317` (drift) and `:182`
  (mortality shim), reached from the herd tick.
- `reserveQualityReport` (`:297`) is a pure report helper consumed by the
  status/observation tools.
- Evidence class: source-verified.

## Notes

- Hazard exposure feeds condition and mortality through `feedQuality` and
  health, so a hazard episode compounds over multiple ticks rather than
  resolving in one. This matches the persona's "before it compounds" goal.
