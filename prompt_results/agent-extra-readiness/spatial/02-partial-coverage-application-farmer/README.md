# The partial-coverage application farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md` against the current tree
(`realism_v1`, seed 1). The lens is narrow: are half-field applications local, observable and
correctly settled end to end through the public tool surface and the 365-day season?

## Verdict

**Ready — partial-coverage application is zone-local, mask-aware, seed-coupled and observable end to
end through the public tool surface; all 13 findings are fixed and regression-tested.**

- **What works.** Zone-scoped `fertilise_field` / `spray_field` / `apply_manure` /
  `spread_pen_manure` reach `applyZoneDECommit` → the E kernels (`applyFertilizerToZones`,
  `applySprayToZones`, `applyManureToZones`). A 2× pass on Z-01 alone deposits 2× N on Z-01 only
  (probe 3: 95 → 319.17 kg/ha) while Z-02 stays at 95. The kernel never mean-dilutes; a partial pass
  is settled from `coverage.doneRuns` (`zoneWorkedFraction`), and the grid delta lands only on the
  worked share with the worked cells carrying the full rate (test + probe 2).
- **Fixed in this pass.** (1) `zoneWorkedFraction` reads the coverage mask and falls back to
  `zoneProgress`; every commit branch passes it into the kernels and raster deltas. (2) The grid
  delta consumes that fraction instead of writing whole zone strips. (3) `bufferMaskBlocked` gates
  `applySprayToZones`. (4) The public `apply_manure` resolves zone scope, writes `zoneSoils` /
  `zoneApplicationLogs` / grid deltas, and refuses unknown zones (probe 4). (5) `spread_pen_manure`
  produces the `manure_soil` work order that reaches `applyManureToZones`. (6) The live zone spray
  commit passes local wind and the wind-adjusted setback; the zone helper and per-cell kernel share
  the 0.7 damage cap (probe 5). (7) The scheduler passes the run seed into spillover, so seed-1 replay
  reproduces it. (8) `get_field_status` accepts `include_zones`, `fieldId` and `fieldIds` (probe 1),
  and settlement is observable via `get_work_orders` (`workedFraction`, `coverageRuns`), zone rows
  (`qDay`, `burn`, `sprayDamage`, `applicationLog`) and `get_zone_detail`. (9) An unzoned partial
  fertilizer pass is refused instead of mean-diluted, and `lat.md/spatial-internals.md` names the live
  `sprayDepositCell` caller.

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` dispatcher / pure-function probes in `probes/` (short runs,
  not a full 365-day dispatcher year; see [verification.md](verification.md) for the limitations).
- `source-verified` — file/symbol reads and live-caller greps against `src/farmbench/`.
- `test-verified` — `tests/unit/engine/partial-coverage-settlement.test.ts`,
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts`,
  `tests/unit/engine/p1-spatial-realism.test.ts`.
- `doc-verified` — the required `lat.md` docs and root `README.md`.

## Report contents

- [verification.md](verification.md) — method, probes, evidence anchors, limitations
- [01-orientation.md](01-orientation.md) — what the agent sees before the pass
- [02-coverage-truth.md](02-coverage-truth.md) — mask rasterization and whether it is carried in
- [03-local-nutrient-deposit.md](03-local-nutrient-deposit.md) — `applyFertilizerToZones`, local burn
- [04-manure-and-buffers.md](04-manure-and-buffers.md) — `applyManureToZones`, setbacks, `apply_manure`
- [05-spray-damage-and-pests.md](05-spray-damage-and-pests.md) — `sprayDamageForDeposit`, spillover
- [06-weather-coupling.md](06-weather-coupling.md) — hail swaths, drift, per-cell weather
- [07-live-callers.md](07-live-callers.md) — caller chain of every named helper
- [08-evidence-settlement.md](08-evidence-settlement.md) — year-scale evidence and observability
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation.seed1.ts` | Tool surface: zones/acres/setbacks visible; `include_zones`/`fieldId` accepted; `include_zones:false` omits zones; zone rows expose burn/sprayDamage/applicationLog |
| `probes/probe-02-coverage-truth.seed1.ts` | Half-field mask rasterization; live zone pass; `get_work_orders` publishes `workedFraction`/`coverageRuns` |
| `probes/probe-03-local-nutrient-deposit.seed1.ts` | 2× rate on half the field deposits only that zone; 0.5 fraction caps the rate |
| `probes/probe-04-manure-and-buffers.seed1.ts` | Zone manure kernel, setback fines, `bufferMaskBlocked`; zone-scoped `apply_manure` writes Z-01 only; unknown zone refused |
| `probes/probe-05-spray-damage-and-pests.seed1.ts` | Local spray burn; zone helper and per-cell kernel share the 0.7 cap; zone-to-zone pest spillover |
| `probes/probe-06-weather-coupling.seed1.ts` | Hail swath per cell; wind drift on the spray kernel; live zone commit passes local wind |
| `probes/probe-08-evidence-settlement.seed1.ts` | Committed 365-day seed-1 reference artifact (no partial-coverage signal) |

Run any probe with `bun <path>` from the repo root; each `.out` file is the captured stdout.
