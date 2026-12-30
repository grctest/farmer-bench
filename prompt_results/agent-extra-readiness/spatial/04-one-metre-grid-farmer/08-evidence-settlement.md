# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
the 1 m grid guarantee holds, or is the mechanic cosmetic?

## What exists (source-verified)

- **Grid quality reaches settlement.** `gridQualityFactorFor`
  (`src/farmbench/engine/spatial/grid-tick.ts:280`) reads
  `state.gridQuality.fields[fieldId].qDay` / `qDayByZone` and returns a clamped
  0..1 factor. Live callers:
  - `src/farmbench/engine/crop-completion.ts:1434` (whole-field harvest),
  - `src/farmbench/engine/crop-completion-harvest.ts:735` (zoned harvest),
  - `src/farmbench/engine/observe-views.ts:4306` (gain explain / projection),
  - `src/farmbench/engine/realism/zone-nav.ts:34` (growing stand valuation).
- `state.gridQuality` is written only on a Night close of a cropped field
  (`applyGridTickToState`, `grid-tick.ts:1735-1755`) and is validated by
  `src/farmbench/engine/state/invariants-extra.ts:2868`. On the fallow opening
  F-001 it is `{ fields: {} }` after a day (probe 4).
- Committed full-year, seed-1, 1 m-grid evidence:
  - `realism/bench/bench.json` — `mode: full-year`, `seed: 1`, `ticks: 1460`,
    `singleMode: { cellM: 1, zonesEnabled: true, gridEnabled: true }`,
    `cells: 161800`, `finalStateHash:
    a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`,
    `tick.p95: 6265 ms`, `gridNightClose.p95: 53.6 ms` (n = 365).
  - `realism/baseline/2026-12-01/baseline.perf.json` pins the same hash as the
    regression baseline.
  - `docs/reference/scripted-year-baseline.json` — seed 1/2/3 scripted
    dispatcher years (`days: 365`), with `profitCents`, `harvestedCropLots` and
    `finalHash`. Seed 1: `terminalNavCents 12,064,668`,
    `profitCents −23,045,970`, `profitable: false`.
  - Tests: `tests/unit/engine/grid-tick-wiring.test.ts`,
    `grid-day-close-receipt.test.ts`, `grid-burn-receipt.test.ts`,
    `grid-audit-fixes.test.ts`, `work-orders-zones.test.ts` cover the tick
    wiring and the coverage cap.

## What is missing (evidence gaps)

1. **The committed reference years record no grid evidence.** The artifact keys
   are only `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`,
   `profitable`, `harvestedCropLots`, `finalHash`. No `gridChecksum`,
   `qDay`, dirty-chunk count or LOD state is published, so a year-scale
   "grid guarantee" cannot be checked from the artifact alone; an operator needs
   `realism/bench/bench.json`, which is a performance artifact (and only seed 1).
2. **The artifact's `ruleset` metadata is stale** (`"standard"`), documented as
   intentional in `scripts/reference-year-common.ts` ("the committed artifact
   predates the single `realism_v1` ruleset"). There is no `standard` ruleset in
   the engine anymore, so the metadata does not describe the run.
3. **The golden test covers 24 ticks, not 1,460.** `tests/golden/noop-run.test.ts`
   advances 24 phases; `lat.md/testing.md` records that the 1,460-tick committed
   shards were removed as impractically slow on the realism grid. The 1,460-tick
   guarantee is therefore rested on the bench artifact, not on a test.
4. **Settlement effect on an agent-visible metric is only via harvest.** In the
   fallow opening state the observation carries no grid quality and
   `state.gridQuality` is empty (probe 4), so an agent farming from day 1 sees no
   grid-derived signal until it plants and the first Night close runs.

## Year-scale limitation of this audit

A 365-day dispatcher year was **not** executed: a phase tick costs ≈3.4 s here
(probe 2 ran 5 ticks in ≈17 s), so 1,460 ticks is ≈1.4 h. The year-scale claim
rests on source verification plus the committed full-year artifacts above
(`realism/bench/bench.json`, `realism/baseline/2026-12-01/baseline.perf.json`,
`docs/reference/scripted-year-baseline.json`). Recorded in
[verification.md](verification.md).

## Verdict

**Partially evidenced.** The mechanic is not cosmetic — grid quality feeds the
harvest settlement factor and `realism/bench/bench.json` proves a seed-1 1 m
full year completes 1,460 ticks to a pinned state hash. But the committed
reference year publishes no grid telemetry of its own and its `ruleset` field is
stale; the 1,460-tick guarantee has no test, only a bench artifact.
