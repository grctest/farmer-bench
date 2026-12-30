# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, `realism_v1` ruleset, seed `1`.

## Method

1. Read the allowed docs only: `README.md`, `lat.md/spatial-internals.md`, `lat.md/spatial-realism.md`, `lat.md/simulation.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
2. Traced every named helper to its live callers with `rg` (see `05-live-callers.md`).
3. Ran four short fixed-seed probes under `probes/` (bun 1.5.0). Each probe starts from `createRun({ seed: '1', catalog })`; probe 4 sets the clock to day 119 morning so the plant work order lands inside the corn planting window, then uses the public dispatcher only.
4. For year-scale evidence, used the committed seed-1 reference artifacts rather than a live 365-day dispatcher year (see below).

## Probes executed

| Probe | Result | Captured output |
|---|---|---|
| `probe-01-orientation.seed1.ts` | No tool exposes the threshold table, per-cell nutrient/spray state, `qDay`, or `burn`; `get_field_status` returns whole-field soil only; `get_zone_detail` returns `cellIdx` only | `probes/probe-01-orientation.seed1.out` |
| `probe-02-threshold-parity.seed1.ts` | Table rows match constants; scalar wrapper uses the same curve; spray caps diverge at 3× label (0.60 vs 0.50) | `probes/probe-02-threshold-parity.seed1.out` |
| `probe-03-mean-dilution.seed1.ts` | Field-mean soil N returns burn 1 while the covered cell burns 0.773; `coverageCappedRate(2, 0.5) = 1`; untouched zone soil unchanged | `probes/probe-03-mean-dilution.seed1.out` |
| `probe-04-live-burn.seed1.ts` | Dispatcher zone pass: Z-01 81,000/81,000 cells burned (`worstFactor` 0.706), Z-02 0/80,800; `qDayByZone` Z-01 0.907 vs Z-02 0.969; `zoneApplicationLogs` recorded `workedFraction: 1`; `get_grid_status` returns `fieldQDay: 1`, `qDayByZone: {}`, no burn | `probes/probe-04-live-burn.seed1.out` |

## Year-scale evidence

A full 365-day dispatcher year is impractical in this environment (a single simulated day costs roughly 15–20 s of wall time through the dispatcher, so 365 days is hours). Instead:

- **Committed seed-1 full-year grid benchmark** — `realism/bench/bench.json` records a full-year `--seed 1` run: `ticks: 1460`, `cells: 161800` (1 m), `gridNightClose.n: 365`, `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. This proves the per-cell grid runs all 1,460 slices and 365 Night closes at 1 m fidelity on seed 1; it does not by itself carry a burn event.
- **Committed seed-1/2/3 scripted-year reference** — `docs/reference/scripted-year-baseline.json` (365-day year per seed) contains no grid/burn/qDay fields (grep: `burn` 0, `qDay` 0, `grid` 0), so it cannot be used to prove threshold behaviour.
- **No-op golden replay** — `tests/golden/noop-run.test.ts` pins sampled phase hashes for a 365-day no-op run; it is a hash-stability check, not a burn check.

This limitation is recorded here and in `08-evidence-settlement.md`.

## Source symbol anchors checked

| Symbol | File | Live callers in `src/` | Notes |
|---|---|---|---|
| `burnFactorsForSoil` | `engine/spatial-nutrients-spray-health.ts:259` | `spatial/kernels.ts:160`, `crop-nutrients.ts:284`, `spatial/grid-tick.ts:1284`, `spatial-nutrients-spray-health.ts:400` | live, single authority |
| `spatialNutrientSprayThresholdTable` | `engine/spatial-nutrients-spray-health.ts:117` | only `src/_elysia/app/src/sessions/observation.ts:8100` | **not on the agent tool surface** |
| `N_BURN_FLOOR` / `N_BURN_RATIO_TRIGGER` / `PK_BURN_RATIO_TRIGGER` / `SPRAY_OVER_RATE_TRIGGER` | same module | `burnFactorsForSoil`, `sprayDamageForDeposit`; kernel imports `N_BURN_FLOOR` for the receipt | constants equal the curve |
| `qDayForCell` | same module (`:1182`) | tests only | **zero live callers** |
| `qDayRollup` | same module (`:1216`) | `spatial/grid-tick.ts:1489` | live |
| `workedFraction` | `engine/spatial/coverage.ts:156` | `scheduler/work-orders.ts:1308` (mask cross-check only) | the burn rate-cap path uses `zoneWorkedFraction`, not this mask measure |
| `buildObservation` | `engine/observe.ts:5509` | dispatcher/runner | no grid/burn/qDay |

## What was not verified at runtime

- A full 365-day dispatcher run under seed 1 (see above).
- A live spray over-rate pass through `spray_field` (label checks refuse a rate above label max, so over-rate depends on calibration/drift and stacking; verified by source + pure-function probe only).
- Harvest settlement of a burned zone (source-verified: `gridQualityFactorFor` at `crop-completion-harvest.ts:735`, `crop-completion.ts:1434`, `observe-views.ts:4306`).
