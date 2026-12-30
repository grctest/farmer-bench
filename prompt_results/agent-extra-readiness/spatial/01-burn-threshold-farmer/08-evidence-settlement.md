# Stage 8 — Evidence and settlement over a full year

Question: does a fixed-seed 365-day year produce observable evidence that the per-cell burn-threshold guarantee holds, or is the mechanic cosmetic?

## What was run

A full 365-day dispatcher year (1,460 ticks, ~4 dispatcher calls per day) is not practical here: one simulated day costs roughly 15–20 s of wall time, so a dispatcher year is hours. The evidence therefore has three layers:

1. **Fixed-seed short dispatcher/hour probes** (`probes/`, seed 1) — show the mechanic end to end through the public tool surface (acute burn, zone isolation, qDay/NAV drop).
2. **Committed seed-1 year-scale artifacts**:
   - `realism/bench/bench.json` — a real `--seed 1` full-year run with the 1 m grid: `ticks: 1460`, `cells: 161800`, `gridEnabled: true`, `gridNightClose.n: 365`, `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. This proves the per-cell grid path survives a full 365-day year at 1 m fidelity and 365 Night closes; it does not itself contain a burn event.
   - `docs/reference/scripted-year-baseline.json` — the published seed 1/2/3 365-day scripted years. Grep shows it carries **no** `burn`, `qDay`, `grid`, or `zone` fields, so it cannot witness the threshold guarantee.
   - `tests/golden/noop-run.test.ts` — sampled hashes over a 365-day no-op year; hash stability only.
3. **Source verification** of the year-scale contracts (four-phase clock, tick order, Night close, snapshot/restore).

## Tick-order evidence on the year clock

- `lat.md/simulation.md#Tick ordering`: `CANONICAL_SYSTEM_ORDER` runs `scheduler` before `agronomy`; `applyGridTickToState` runs at the tail of the agronomy system (documented in `lat.md/spatial-internals.md:5`).
- `lat.md/spatial-realism.md#Grid truth`: `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1460`; Night is a real fourth slice, so a 365-day year applies all 1,460 slices. `realism/bench/bench.json` (`ticks: 1460`, `gridNightClose.n: 365`) confirms that cadence.
- Zone commits land in the raster before the next kernel slice (`grid-tick.ts:1830-1845`) and again before the Night close (`grid-tick.ts:1705-1715`).

## Is the mechanic cosmetic?

Not entirely, but it is **partly** cosmetic at year scale:

- Observable: a burned zone's `qDay` drops (0.969 → 0.907 in probe 4) and that `qDay` multiplies the growing-crop NAV in `zoneCropValues` (`realism/zone-nav.ts:34`, `scoring.ts:1586`) — so a seasonal burn lowers the scored NAV while the crop is in the ground.
- Not observable to the agent: no tool returns `qDay` or the burn receipt; `get_grid_status` reports placeholder `fieldQDay: 1` on M/A/E ticks.
- Not carried to harvest: zoned harvest settlement (`crop-zone-commit.ts`) never consumes `gridQualityFactorFor`, and only the last Night's `qDay` is retained — so a mid-season burn can be fully gone (in soil uptake terms) by the harvest Night and leave no yield/grade effect.

So over a full year, the per-cell guarantee is **implemented and enforced**, but its settlement footprint is limited to the same-day/last-night `qDay` and the growing-crop NAV mark. To make the mechanic decisive over a season the grid qDay needs to accumulate into the zone stand's cumulative quality (or into a season burn ledger) and the zoned harvest path needs to consume it.

## Verdict for this stage

The guarantee holds and the year runs it, but the evidence chain is incomplete: year-scale reference artifacts do not record burn/qDay, and settlement stops at the growing-crop NAV. See `verification.md` for the recorded runtime limitation.
