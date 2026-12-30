# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that all layers are live, or do most sit at seed values?

## Answer

**The full year runs, but the default path does not produce observable evidence that "all layers are live" through the agent tool.** The committed seed-1 reference artifact proves a 1460-tick year completes; the per-layer inventory evidence is only partially available and is mostly absent from the agent tool payload.

## Year-scale evidence (limited)

Full 365-day dispatcher runs are impractical in this environment (~10s+ per simulated day; the committed runtime is ~40 minutes). The committed fixed-seed reference artifacts were inspected instead:

- `realism/bench/bench.json` (seed `"1"`, `mode: "full-year"`, `ticks: 1460`):
  - `singleMode: { cellM: 1, zonesEnabled: true, gridEnabled: true, livestockDetail: "individual" }`
  - `cells: 161800`, `gridEnabled: true`
  - `gridNightClose.p50: 34.50 ms`, `p95: 53.64 ms`
  - `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`
- `realism/baseline/2026-12-01/baseline.perf.json` pins the same seed-1 year and hash.

These artifacts show the year completes and that the grid Night close runs 365 times, but they do **not** record per-layer means or prove that the seed-only layers changed.

## Short fixed-seed probes (`--seed 1`)

- After 4 phases on the seeded `F-001` field (fallow), `get_grid_status` reports `fieldQDay: 1`, `qDayByZone: {}`, `lastNightClosed: null`. No settlement quality is produced because no crop is active (`isCroppedField` false).
- On a controlled 64×64 m field, one fallow day changed only `moistureMm`. All other 17 layers remained at their seeded means (`nitrogenKgHa ≈ 53.15`, `phosphorusKgHa = 18`, `potassiumKgHa ≈ 130`, `ph = 6.5`, `organicMatterPct = 4.2`, `q*` all `0`).
- With `enableReservedRasterKernels: true`, the reserved run wrote `qPest = 0.8275`, `weedSeedbank01 = 0.04`, and neutral `1` into the other quality layers, showing the seam is real but opt-in.

## Settlement path

- `gridQualityFactorFor` reads `state.gridQuality.fields[fieldId].qDay` / `qDayByZone` and returns a clamped 0..1 multiplier (`src/farmbench/engine/spatial/grid-tick.ts:280`).
- Live settlement callers: `crop-completion.ts:1434` (flower/quality completion), `crop-completion-harvest.ts:735` (harvest yield/quality), and `observe-views.ts:4306` (observation).
- Because a fallow seeded field never calls `closeNightChunks`, its `qDay` is never written to `state.gridQuality`, and `gridQualityFactorFor` returns `1`. A profitable year therefore needs a planted crop whose grid quality closes at Night for the layer inventory to affect settlement.

## What works

- The engine can process a full 1460-tick seed-1 year with a 1 m, 161,800-cell grid and a Night close on each day.
- When a cropped field closes, closed quality flows into settlement via `gridQualityFactorFor`.
- The snapshot/replay path preserves the full grid across the year.

## What is broken or missing for an agent

1. **No observable per-layer evidence of liveness.** The agent sees checksums and moisture only; it cannot see whether `emergence01`, `weedSeedbank01` or `q*` changed over the year.
2. **Fallback fields produce no quality settlement.** A year played on fallow fields leaves `gridQuality` absent and `gridQualityFactorFor === 1`; the agent cannot distinguish this from "grid quality had no effect".
3. **Year-scale artifacts are performance-only.** `realism/bench/bench.json` proves timing/hash stability, not layer coverage.

## How to fix

- Add a bounded per-layer summary (`mean`, `min`, `max`, `changedSinceSeed`) to `get_grid_status`, plus a `gridQuality` presence flag, so an agent can verify layer liveness during a year.
- Add a `qi`-style validation/probe that asserts each layer's mean changed over a planted season (or explicitly reports seed-only status for reserved layers).
- Record layer coverage in the year proof artifact so the committed seed-1 evidence answers the layer-inventory question, not just performance.
