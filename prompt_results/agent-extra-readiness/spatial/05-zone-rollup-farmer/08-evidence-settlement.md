# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that the rollup
guarantee holds, or is the mechanic cosmetic?

## What works

- **The mechanic is not cosmetic.** The rollup is written by the live tick, read by scoring (`cropAssetValues` → `zoneCropValues`), and applied at harvest (`gridQualityFactorFor`). Probe 3 shows NAV moving by the acreage-weighted amount in the same seeded run, and probe 2 shows the weighting itself.
- **The tick cadence matches a full year.** `GRID_TICKS_PER_YEAR` = `TICKS_PER_CROP_YEAR` = 1,460 (365 days × 4 phases) and the committed seed-1 full-year realism bench records 1,460 ticks with `gridEnabled: true`, `zonesEnabled: true`, `cellM: 1`, `cells: 161800`, and 365 Night closes (`probes/probe-04-year-scale-evidence.seed1.out`).
- **The committed reference artifact is reproducible.** `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json` agree on seed 1, 1,460 ticks and final hash `a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`.
- **A restored/clean session can prove the same values**: `gridLiveChecksum` hashes live bytes rather than the cached Night checksum, so a dropped zone write shows up.

## What is broken or missing

- **No agent-visible year-scale proof of the rollup.** The persisted `state.gridQuality` is not projected into the observation or the season result, and `get_grid_status` reads `lastGridTickStats()` (process-local) rather than the state seam. After a resume or a fresh process, the quality readout is absent until the next tick.
- **The standard-ruleset reference year (`docs/reference/scripted-year-baseline.json`) is not zoned**, so it cannot serve as rollup evidence; only the realism bench covers the zoned grid year.

## Evidence

- `probes/probe-04-year-scale-evidence.seed1.out` — calendar constants and committed seed-1 realism artifacts.
- `probes/probe-03-live-zone-nav.seed1.out` — live tick/scoring settlement.
- `realism/bench/bench.json`, `realism/baseline/2026-12-01/baseline.perf.json`, `docs/reference/scripted-year-baseline.json`.

## Limitations

A full 365-day live dispatcher year was **not** executed in this environment:
5 simulated days took ≈28 s in probe 3, so 365 days would take ≈35 minutes plus
tool overhead. Year-scale claims rest on the committed seed-1 bench and source
verification, not a fresh full-year dispatcher run.

## Fix

Persist the closed quality summary into the observation/season result (F-01) so
the rollup is provable without the process-local grid stats, and add a
seed-1 realism reference-year attempt that records final `qDayByZone` and zone
NAV so the year-scale rollup guarantee has a committed artifact of its own.

