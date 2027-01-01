# Testing prompt: The dryland / water-limited stress farmer

Audit of `prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md`, re-derived from
the current tree (`src/farmbench`, `lat.md`) on 2026-12-28.

## Verdict

**Pass — the dryland/water-limited path is enforced; every finding is implemented and verified except F-10, which is environment-limited (Blocked).**

Post-implementation verification (2026-12-30): the water/irrigation/insurance unit suite is
green (31 pass / 0 fail across `water-rights.test.ts`, `irrigation-winter-frost.test.ts`,
`enh-prevented-planting.test.ts`, `v3-water-irrigation-fixes.test.ts`), the read-only
`get_water_status` planned values and `get_imagery_status` field filter reach their handlers,
`schedule_fertigation` validates fertilizer before booking irrigation, frost-override planting
stamps `field.frostRiskFlag`, partial-field water-right requests are refused, `test_well` is
capped once per crop year, and the stage-weight wording matches delivered root-zone value.
A new seed-1 dispatcher regression (`tests/unit/engine/dryland-water-limited-stress.test.ts`)
pins the dryland flow. F-10 (a 365-day NAV comparison) is Blocked as environment-limited:
one seeded day (4 ticks) costs ~18 s, so a 365-day / 1,460-tick run is ≈ 2.4 h and the
300 s CLI timeout stands. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md#bounded-full-year-probe-environment-limited).

Original audit summary (2026-12-28):

- The water limit is genuinely binding and perceptible: a seeded run (seed `1`) starts with one
  40-acre `home_place_40` field whose lazily implied farmstead well (25 ML / year ≈ 47.6 LPM,
  0.42 mm/day) and a bought river surface right (80 ML, 315 LPM, 2.80 mm/day) refuse a 20 mm pass
  with `WELL_CAPACITY_EXCEEDED` naming `irrigate_field`. Rights, sensing, scheduling, drainage,
  frost, winterisation and yield/insurance paths all exist and were exercised with fixed-seed
  runtime probes.
- The original audit recorded 11 failing water/insurance unit tests and two read-only argument
  surfaces rejected by the narrowed provider schema; both issues are resolved in the
  implementation pass documented in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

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
