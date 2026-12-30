# The partial-coverage application farmer — agent-extra readiness audit

Audit of `prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md` against the current tree
(`realism_v1`, seed 1). The lens is narrow: are half-field applications local, observable and
correctly settled end to end through the public tool surface and the 365-day season?

## Verdict

**Partially ready — zone-granularity partial application is live and honest, but sub-zone coverage is
unwired, the coverage mask is never consumed, and the manure tool bypasses zone/grid truth.**

- **What works.** Zone-scoped `fertilise_field` / `spray_field` reach `applyZoneDECommit` → the E kernels
  (`applyFertilizerToZones`, `applySprayToZones`). A 2× pass on Z-01 alone deposits 2× N on Z-01 only
  (95 → 319.17 kg/ha) while Z-02 stays at 95 (probe 3). The kernel never mean-dilutes, and
  `coverageCappedRate` only caps a partial pass (0.5 → 1×) when a fraction is supplied (probe 3).
  `applySpilloverProducer` moves pest pressure to the neighbouring zone on commit (probe 5).
  The rasterizer marks only worked cells (probe 2: 81,000 / 161,800 cells, 0.5006 worked) and work
  orders validate the mask against `doneAcres`.
- **What is broken or missing for an agent.** (1) The live zone-commit path only fires at
  `zoneProgress === 100`, so `zoneWorkedFraction` is always 1 — the `workedFraction` cap is inert in
  live runs and sub-zone partial coverage deposits nothing. (2) The crisp coverage mask
  (`order.coverage.doneRuns`) is persisted and validated but never read by any deposit helper or the
  grid delta — `applyZoneCommitDeltas` writes whole zone strips. (3) `bufferMaskBlocked` has zero
  callers (only its declaration and a unit test); setbacks are soft-fined via `manureSetbackCheck`, not
  blocked. (4) The public `apply_manure` tool writes only `field.soil`, ignores `zoneId` (returns `OK`),
  and never touches `zoneSoils` or the grid — on a realistic zoned field it deposits nothing where the
  crop and the raster read (probe 4: field ΔN 0.74, Z-01/Z-02 ΔN 0). (5) `applySprayToZones` is called
  without `windMs` by the zone commit, so zone-level spray damage ignores wind drift that the grid tick
  later applies to the raster. (6) The zone spray damage cap (0.7) and the per-cell kernel cap (0.5)
  diverge above 2.5× label (probe 5: 0.70 vs 0.50 at 5×). (7) `get_field_status` rejects its documented
  `include_zones` flag and camelCase `fieldId` with `VALIDATION_ERROR`, and no tool publishes the
  coverage mask, the rasters or a burn receipt.

## Evidence classes

- `runtime-probed` — fixed-seed `--seed 1` dispatcher / pure-function probes in `probes/` (short runs,
  not a full 365-day dispatcher year; see [verification.md](verification.md) for the year-scale evidence
  used instead).
- `source-verified` — file/symbol reads and live-caller greps against `src/farmbench/`.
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
| `probes/probe-01-orientation.seed1.ts` | Tool surface: zones/acres/setbacks visible; `include_zones` refused; mask/raster unseen |
| `probes/probe-02-coverage-truth.seed1.ts` | Half-field mask rasterization; live zone pass with `workedFraction: 1` |
| `probes/probe-03-local-nutrient-deposit.seed1.ts` | 2× rate on half the field deposits only that zone; 0.5 fraction caps the rate |
| `probes/probe-04-manure-and-buffers.seed1.ts` | Zone manure kernel, setback fines, `bufferMaskBlocked`; `apply_manure` skips zones/grid |
| `probes/probe-05-spray-damage-and-pests.seed1.ts` | Local spray burn, damage cap divergence, zone-to-zone pest spillover |
| `probes/probe-06-weather-coupling.seed1.ts` | Hail swath per cell; wind drift on the spray kernel; zone commit omits `windMs` |
| `probes/probe-08-evidence-settlement.seed1.ts` | Committed 365-day seed-1 reference artifact (no partial-coverage signal) |

Run any probe with `bun <path>` from the repo root; each `.out` file is the captured stdout.
