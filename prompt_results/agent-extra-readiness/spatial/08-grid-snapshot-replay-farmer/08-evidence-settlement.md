# Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that persisted replay holds, or was only the in-memory round-trip verified?

## Contracts (docs)

- [lat.md/architecture.md#Run lifecycle](../../../../lat.md/architecture.md) — `scoreFarmRun` turns settled state into the score; snapshots and archives carry the evidence.
- [lat.md/simulation.md#Phase clock](../../../../lat.md/simulation.md) — 4 phases/day, 1,460 ticks per crop year.
- [lat.md/spatial-realism.md#Grid snapshots](../../../../lat.md/spatial-realism.md) — `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1,460`.

## What was verified at runtime (short-horizon, seed 1)

- Persisted restore at the **newest** committed frame reproduces the live grid checksum exactly (probes 04/05: `c0730ab2`, `checksumV2 = c716e28d`).
- 4 real `grid_snapshot` rows were written across snapshots by real `end_phase` commits (probe 04).
- Cross-frame replay diverges (probe 05, scenario A) while `stateHash` stays equal.

## Does settlement observe grid replay?

- Scoring uses `FarmState` (`src/farmbench/engine/scoring.ts#scoreFarmRun`); grid truth enters only through `gridQualityFactorFor` at harvest (`src/farmbench/engine/crop-completion.ts:1434`, `crop-completion-harvest.ts:735`, `observe-views.ts:4306`) and through `environmentalQualityBreakdown`. A restored-but-diverged grid (probe 5) therefore alters future quality/settlement but **not** `stateHash`.
- No persisted artifact records a terminal `gridLiveChecksum`, so a later replay cannot prove that its restored rasters match the uninterrupted run's final rasters. The replay output only compares two restores of the same records (`replay.ts:540`).

## Year-scale evidence

A full 365-day dispatcher year is impractical in this environment (one simulated day costs ~10-15 s even for the no-op loop; 365 days is hours), so it was not run. The committed reference artifacts are:

- `realism/bench/bench.json` — full-year `--seed 1`, `ticks: 1460`, `gridEnabled: true`, `cellM: 1`, `cells: 161800`, `gridNightClose.n: 365`, `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. This proves the 1 m grid runs all 1,460 slices and 365 Night closes over a full year on seed 1, but it carries **no grid snapshot/replay evidence**.
- `docs/reference/scripted-year-baseline.json` — 365-day scripted-year baseline for seeds 1-3 (`finalHash` only; no grid/snapshot fields).
- `tests/golden/noop-run.test.ts` — sampled phase hashes for a full-year no-op run; a hash-stability check, not a grid replay check.

## Verdict for this stage

**No year-scale evidence that persisted grid replay holds.** Only short-horizon persisted replay was observed, and the multi-frame case fails. A proper year-scale test would need a live full-year run (or a committed artifact containing the terminal `gridLiveChecksum`) plus a replay that compares that checksum, which currently does not exist.
