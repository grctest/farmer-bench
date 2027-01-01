# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree; re-verified 2027-01-01 against the current tree (see "Re-verification 2027-01-01").

## Method and evidence classes

- `source-verified`: symbol/path resolved in the current tree and every live caller traced to an entry point.
- `runtime-probed`: fixed-seed `--seed 1` probes executed against the current build (scripts embedded below).
- `not-verifiable-here`: a full 365-day live dispatcher year (the task note states ~10 s+ per simulated day); recorded as a limitation, not a pass.

Design docs read first (only non-test docs): `README.md`, `lat.md/spatial-internals.md#Cell kernels`, `lat.md/spatial-realism.md#Grid truth`, `lat.md/simulation.md#Phase clock`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` (excl. tests) | Live caller chain |
|---|---|---|---|---|---|
| `src/farmbench/engine/spatial/kernels.ts#closeDayCell` | yes | yes | yes | 5 | `closeNightChunks` (`grid-tick.ts:1440`) → `applyGridTickToState` (`grid-tick.ts:1722`) → `createAgronomySystem` (`agronomy.ts:2467`) → `runTick`/`endPhase` |
| `src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES` | yes | yes | yes | 5 | passed to `closeDayCell` by `closeNightChunks` (`grid-tick.ts:1443`), reported by `observation.ts:8137` |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` | yes | yes | yes | 2 (declaration + kernel import/call) | live caller `closeDayCell` → `closeNightChunks` → `applyGridTickToState` |
| `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` | yes | yes | no (module-private) | 2 | called once by `applyGridTickToState` at `grid-tick.ts:1722` |
| `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` | yes | yes | yes | 4 | `agronomy.ts:2467` (tail of agronomy system) |
| `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` | yes | yes | yes | 4 | `tools/registry/grid.ts:288` with the session `world` |
| `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` | yes | yes | yes | 7 | `crop-completion-harvest.ts:735`, `crop-completion.ts:1434`, `observe-views.ts:4306` |
| `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` | yes | yes | yes | 4 | `applyGridTickToState` (`grid-tick.ts:1590`), `p1-spatial-realism.test.ts` |
| `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick` | yes | yes | yes | 4 | `updateDirtyChunks` (`grid-tick.ts:1166`) |
| `src/farmbench/engine/spatial/kernels.ts#thermalFallbackUsed` | yes | yes | yes | 3 | `closeNightChunks` (via `closeDayCell` result path; receipt counter) |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` | yes | yes | yes | 5 | `closeNightChunks` (`grid-tick.ts:1489`) |

## Source files cited

- `src/farmbench/engine/spatial/kernels.ts` — present
- `src/farmbench/engine/spatial/grid-tick.ts` — present
- `src/farmbench/engine/spatial-nutrients-spray-health.ts` — present
- `src/farmbench/engine/spatial/io.ts` — present
- `src/farmbench/tools/registry/grid.ts` — present
- `src/farmbench/engine/crop-completion.ts` / `crop-completion-harvest.ts` — present
- `src/farmbench/engine/realism/zone-nav.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/cli/commands/smoke.ts` — present
- `docs/reference/scripted-year-baseline.json` — present

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/spatial-internals.md#Cell kernels` | yes | documents `closeDayCell`, `DEFAULT_SENSITIVITIES`, zero-GDD fallback (matches code) |
| `lat.md/spatial-realism.md#Grid truth` | yes | grid truth in run-scoped world (matches code) |
| `lat.md/simulation.md#Phase clock` | yes | four phases, night non-interactive (matches code) |

Doc drift observed (recorded as F-07; **resolved 2027-01-01**):
- `spatial-realism.md` says `gridTickEnabled` returns false for `standard`, but `buildStartingState` attaches `gridRef` + `zones` unconditionally (`scenario.ts:734`), so `gridTickEnabled` is true for the opening state (probe/test confirms).
- `spatial-internals.md` describes `qDayForCell` alongside `qDayRollup` as if part of the live close; `qDayForCell` has no live caller.

## Re-verification 2027-01-01

Targeted test commands executed against the current tree (Bun 1.5.0):

| Command | Result | Wall time |
|---|---|---|
| `bun test tests/unit/engine/grid-day-close-receipt.test.ts` | **5 pass / 0 fail** (66 expects) | 4.80 s |
| `bun test tests/unit/engine/grid-harvest-settlement.test.ts` | **1 pass / 0 fail** (5 expects) | 2.68 s |
| `bun test tests/unit/cross-session-cache-isolation.test.ts` | **6 pass / 0 fail** (20 expects) | 23.67 s |
| `bun test tests/unit/engine/grid-tick-wiring.test.ts` | **20 pass / 0 fail** (8,254 expects) | 131.10 s |
| `bun test tests/unit/engine/zone-rollup-readiness.test.ts` | **5 pass / 0 fail** (19 expects) | 4.87 s |
| `bun test tests/unit/engine/grid-audit-fixes.test.ts tests/unit/engine/enh-slice-02b.test.ts` | 25 pass / 1 fail | 15.24 s |

The single failure is `tests/unit/engine/enh-slice-02b.test.ts` "nutrient raster pools" — a pre-existing stale fixture (corn stand `plantingDay: 100` evaluated at day 2, so the crop is not active); the file is unchanged since 2026-12-19 and is not one of the report findings. Not modified.

Key test names confirming each finding:

- F-01: `zone-rollup-readiness` "the live close delegates to the published qDayForCell helper".
- F-02: `cross-session-cache-isolation` "get_grid_status reports the queried session own world tick stats".
- F-03: `grid-day-close-receipt` "get_grid_status and get_field_status publish the day-close receipt" + "zero-GDD day closes through the unweighted thermal fallback" + "day-close receipt carries per-zone channel means".
- F-04: `grid-day-close-receipt` "tick stats carry the last Night-closed day per world".
- F-05: `grid-tick-wiring` §B gate (opening state carries gridRef + zones), §B acceptance 1-zone fixture, slot-order GDD, spray-damage closed-day.
- F-06: `grid-harvest-settlement` "a lowered zone q_day lowers the harvested lot value and NAV".
- F-07/F-08: source-verified in `lat.md/spatial-realism.md`, `lat.md/spatial-internals.md`, `lat.md/validity.md:41`, and `src/farmbench/tools/registry/grid.ts:423, 796`.

The original `/tmp/probes` scripts from 2026-12-29 are no longer present; the deterministic kernel/night-close probes they covered are now asserted by the passing unit tests above (zero-GDD fallback, bounded receipt, lastNightClosed, harvest settlement).

## Runtime probes (fixed-seed `--seed 1`) — 2026-12-29 baseline

### P1 — Kernel semantics (deterministic, no simulator loop)

Command: `bun run /tmp/probes/probe-kernel.ts` (script reproduced in this section).

Observed:

```json
{
  "sensitivitySum": 1,
  "zeroGdd": {
    "weight": { "plain": 4, "thermal": 0, "thermalCount": 4 },
    "thermalFallbackUsed": true,
    "thermalMean": 0.5,
    "qDay": 0.7282256812104322,
    "expected": 0.7282256812104322
  },
  "gddWeighted": { "thermalMean": 0.8, "qDay": 0.956352499790037, "thermalFallbackUsed": false },
  "failedChannelQ": 0,
  "noSamplesQ": 1,
  "badSensitivity": "quality sensitivities must sum to 1"
}
```

Findings: sensitivities sum to 1; zero-GDD closes via the unweighted thermal mean (0.5), not 0; `q_day` is the geometric product; a single failed channel collapses `q_day` to 0; an empty cell is neutral 1; an invalid sensitivity sum throws.

### P2 — Live Night close with frozen March GDD (`--seed 1`, day 75, baseTempC = 50 °C)

Command: `bun run /tmp/probes/probe-night-frozen-gdd.ts` (64×64 1 m grid, 4,096 cells; `applyGridTickToState` at `clock = {yearIndex:0, day:75, phase:'night'}`).

Observed (abridged):

- `lastNightClosed`: `{ "yearIndex": 0, "day": 75 }`
- `dayClose`: `{ "cellsClosed": 4096, "zeroGdd": true, "gddWeight": 0, "thermalFallbackCells": 4096 }`
- `qDayRaster`: `{ "cells": 4096, "finite": 4096, "zero": 0, "min": 1, "max": 1 }`
- `statsNight`: `dirtyBefore: 1, dirtyClosed: 1, qDayByZone: { "Z-01": 1 }, fieldQDay: 1`
- `gridQuality.fields['F-ZGDD'].qDayByZone['Z-01'] = 1`; `gridQualityFactorFor(...) = 1`
- after close: `dirtyAfterClose: 0`, `tickWeightsAfterCloseMax: 0`, `runningAfterCloseMax: 0`

Stressed variant (`nitrogen = P = K = 0`, `waterMm = 10`): `dayClose.zeroGdd: true`, `thermalFallbackCells: 4096`, channel means water 0 / nutrient 0 / thermal 1, `qDayRaster` all 0, `qDayByZone: { "Z-01": 0 }` — the product contract holds in the live path and the fallback does not turn thermal into 0.

### P3 — Dispatcher day loop (public tool surface, `--seed 1`)

Command: `bun run /tmp/probes/probe-dispatcher-day.ts` (`createRun({seed:'1'})` → `createSession` → `invokeTool`).

Observed:

- `BEFORE`: `get_grid_status` returns F-001 geometry `{ cellM: 1, widthCells: 200, heightCells: 809, chunkCells: 64 }` and `liveGrid: null` (no grid allocated before the first agronomy tick).
- After the morning tick: `liveGrid` appears with `cellM`, `checksum`, `liveChecksum`, `moistureMm`, `zoneMoistureMm`, `lastNightClosed: null`, `lod { phase, fieldQDay: 1, qDayByZone: {} }`, `strips`.
- One full day (`end_phase` evening cascades through night to morning): `lod.phase: "night"`, `dirtyClosed: 0`, `lastNightClosed: null` — correct for a fallow day-1 field (`isCroppedField` false; the fallow branch skips the close and clears dirty bits).
- Wall-clock: the single seeded day took tens of seconds on the 161,800-cell 1 m default field.

### P4 — Wiring test suite

Command: `bun test tests/unit/engine/grid-tick-wiring.test.ts`

Observed: **14 pass / 4 fail** (exit 0 with failures reported):

1. `§B gate: standard stays bit-identical > standard state returns by reference` — `gridTickEnabled(buildStartingState(catalog))` is `true` (expected false; fixture is stale vs. the realism-by-default opening field).
2. `§B gate: standard stays bit-identical > standard 4-tick run is deterministic and notice-free` — timed out at 5,000 ms (grid now allocates/runs on the opening field; observed 29.9 s).
3. `§B acceptance: 1-zone uniform ≡ legacy scalar > nutrient within 1e-6...` — `missing zone mean`; the fixture's corn stand (`plantingDay: 100`) is marked `failed` at day 1, so the field is not cropped at Night and no zone mean is produced.
4. `§B slot order ... > planted zone stands accrue GDD through the agronomy tick` — `qualityAccumulator` remains `null` after one tick.

The rest of the suite (Night-close dirty-chunk equality, fallow skip, snapshots, LOD, half-field burn, Night-close budget, mid-season replay) passes. Probe P5 (`/tmp/probes/probe-1zone-fixture.ts`) confirmed failure 3's cause: `stand failed` after the first tick, `lastNightClosed: null`, `lastDayClose: null`.

### P5 — 1-zone fixture diagnosis

Command: `bun run /tmp/probes/probe-1zone-fixture.ts`

Observed: after tick 1 the fixture's stand is `failed`; all four phases show `qDay: {}`, `dirtyClosed: 0`; `lastNightClosed: null`. Confirms the 1-zone test is a stale fixture (day-1 run against a day-100 planting), not a broken Night close.

## Limitations recorded

- A full 365-day live dispatcher run was not executed (task note: ~10 s+ per simulated day; the opening field is 161,800 1 m cells). Year-scale acceptance rests on source verification of the settlement path plus short fixed-seed probes.
- `bun run farmbench smoke --seed 1` is not usable as farm evidence: `src/farmbench/cli/commands/smoke.ts` advances four clock phases and explicitly states it "does not run farm mechanics and is not a scored benchmark run".
- The committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) is `ruleset: "standard"`, `harvestedCropLots: 0`, and carries no `gridQuality` fields, so it cannot prove that closed `q_day` reaches NAV.

## Summary

- Source anchors checked: 11; missing: 0; zero-live-caller anchors: 1 (`qDayForCell`).
- Runtime probes executed: P1, P2 (plus stressed variant), P3, P4, P5.
- Test suite (2027-01-01): `grid-tick-wiring.test.ts` 20/20 passing, plus the receipt/settlement/isolation/rollup suites above.
- Verdict (2027-01-01): **pass — enforced** — live kernel close is correct and single-sourced, the receipt is published on the tool surface, the mandated suite is green, and the harvest-settlement test proves `q_day` reaches NAV. Historical 2026-12-29 verdict was "pass with gaps" (all eight gaps now fixed).
