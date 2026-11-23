# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that geometry is correct, or is it only asserted in tests?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke phase plumbing | 4 phases advanced, `stateHash e4f7b0d0…` | `bun run farmbench smoke --seed 1` |
| Requested test probes | 12/12 crop-zones, 17/17 grid-tick-wiring pass | `bun test tests/unit/engine/{crop-zones,grid-tick-wiring}.test.ts` |
| 365-day realism year (10 m) | `steps: 1460`, `navCents: 10710290`, `finalHash 50b0897f…`, exit 0 | `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` |
| 1 m 365-day year | exceeded a 420 s ceiling (probe limitation, not an assertion) | same command with `--cellM 1` |
| Night strip close on a cropped field | `dirtyClosed: 2`, `qDayByZone {Z-70:0, Z-30:0}`, `nutrientQByZone {1,1}` | `sp12-night.ts` (cellM 10, 8 phases) |
| Checksum coverage | q-day mutation did not change snapshot checksum `a45d8d6c` | `sp12-night.ts#qDayHashProbe` |
| Geometry visibility | `liveGridKeys` = `cellM, checksum, moistureMm, zoneMoistureMm`; no strips/headland | `sp12-dispatcher.ts` |
| Squeezed-zone readability | `get_grid_status → HARNESS_ERROR: zone covers no grid cells` | `sp12-dispatcher.ts`, `sp12-night.ts` |
| Rollup neutrality | empty 10-acre zone moved field mean 0.5 → 0.55 | `sp12-rollup.ts` |
| Headland contradiction | `get_field_status` reports 4 ac headland; grid shows 0 headland rows | `sp12-fieldstatus.ts` |

## What works

- The clock and horizon are real: a seeded realism year runs exactly 1460 ticks and emits a stable terminal hash/NAV, matching `lat.md/simulation.md#Phase clock` and `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`.
- With a live crop stand, Night close actually walks the strips and produces per-zone quality numbers on the deterministic seed-1 path — the mechanism is not a test-only fiction.

## What is broken or missing for an AI agent

- **The default 365-day `run` never exercises strip geometry.** The no-op driver plants no crop, so `isCroppedField` (`grid-tick.ts:370-373`) is false and the Night branch clears dirty bits without a close (`grid-tick.ts:751-767`). The 1460-tick run therefore produces no `qDayByZone` evidence at all. Only a planted realism scenario does, and only in module-local `lastStats`.
- **Nothing in the public tool surface turns the year into geometry evidence.** No tool emits strip row ranges, covered-cell counts, headland rows, zone checksums, or rollup history; `get_grid_status` is limited to four keys, and observations do not mention strips (`observationMentionsStrips: false`).
- **The zone rollup cannot settle.** `qDayRollup` output is confined to `lastGridTickStats` (stage 7), which nothing in `src/` reads. It posts no ledger entry, changes no NAV line, and gates no work order, so a mis-weighted 70/30 or a swallowed 30-acre headland is economically invisible in a full season.
- **The checksum that is persisted does not cover the zone raster** (stage 6), so even the archive evidence cannot detect a strip-geometry change.
- **`lat.md/spatial-internals.md#Coverage masks` promises worked-area proof**, but `workedFraction`/`rasterizePasses` are not on the strip path probed here; the strip builder has no coverage output an agent can read.

## Fix

1. Emit a per-field `gridGeometry` block at the end of `farmbench run --ruleset realism_v1 --seed 1` containing strip bands, covered cells, headland cells, per-zone `qDay`, and the q-day-inclusive checksum; back `get_grid_status` with the same records.
2. Feed `rollup.byZone` into a persisted field realism seam consumed by observation and at least one settlement path, so a squeezed or mis-weighted zone has an observable economic effect (or label the entire zone-quality rollup advisory in `lat.md/spatial-realism.md#Grid truth`).
3. Add a seed-1 integration test that plants a 70/30 field, runs a full season at `--cellM 10`, and asserts strip bands, headland exclusion, and per-zone means from the *published* output — not from `lastGridTickStats`.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370-373`, `#applyGridTickToState:725-767`, `#lastGridTickStats:162-168`; `lat.md/spatial-internals.md#Coverage masks`; `lat.md/simulation.md#Phase clock`; probes `sp12-year10.out`, `sp12-night.out`, `sp12-dispatcher.out`, `sp12-rollup.out`, `sp12-fieldstatus.out`, `sp12-strips.out`.
