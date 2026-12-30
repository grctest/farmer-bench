# Testing prompt: The dryland / water-limited stress farmer

Audit of `prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md`, re-derived from
the current tree (`src/farmbench`, `lat.md`) on 2026-12-28.

## Verdict

**Conditional pass — constraints are real and mostly reachable, but the pass is not clean.**

- The water limit is genuinely binding and perceptible: a seeded run (seed `1`) starts with one
  40-acre `home_place_40` field whose lazily implied farmstead well (25 ML / year ≈ 47.6 LPM,
  0.42 mm/day) and a bought river surface right (80 ML, 315 LPM, 2.80 mm/day) refuse a 20 mm pass
  with `WELL_CAPACITY_EXCEEDED` naming `irrigate_field`. Rights, sensing, scheduling, drainage,
  frost, winterisation and yield/insurance paths all exist and were exercised with fixed-seed
  runtime probes.
- The pass is **not clean**: 11 targeted unit tests in the water/insurance area fail against the
  current tree (2 look like real regressions, the rest are stale expectations), and two documented
  read-only argument surfaces (`get_water_status` planned energy, `get_imagery_status` field filter)
  are rejected by the narrowed provider schema before reaching the handler.

## Evidence classes used

| Class | Meaning |
|---|---|
| `docs-verified` | `lat.md` statements read against the current `lat.md/` tree. |
| `source-verified` | Cited file/symbol read in the current `src/farmbench` tree. |
| `runtime-probed` | Executed with Bun against seed `1` (no live model provider, no network). |

## Report contents

- [01-rights-and-feasibility.md](01-rights-and-feasibility.md) — rights, feasibility, rejections
- [02-sensing.md](02-sensing.md) — water status, sensor advice, imagery, observation
- [03-scheduling.md](03-scheduling.md) — irrigation orders, energy, stage weights, VRI, fertigation
- [04-drainage-utilities-power.md](04-drainage-utilities-power.md) — tile, outlets, assets, power
- [05-frost-winterisation.md](05-frost-winterisation.md) — frost gate, arming, winterisation, burst
- [06-yield-insurance-profit.md](06-yield-insurance-profit.md) — water stress, prevented planting, survivability
- [verification.md](verification.md) — anchors, commands, probe transcripts, failing tests
- [findings-and-fixes.md](findings-and-fixes.md) — findings ranked by severity with file/symbol fixes

## Scope and method

- Scope kept to agentic farming operations and engine functionality; home life and succession
  planning were excluded as instructed.
- No weather or water constants were changed. No `src/`, test, catalog, config or `lat.md/` file
  was modified.
- Fixed seed `1` (`createRun({ seed: '1' })`) and `bun test` only; no live provider was invoked.
- `prior/` and `probes/` were left untouched (neither exists in this report folder).
