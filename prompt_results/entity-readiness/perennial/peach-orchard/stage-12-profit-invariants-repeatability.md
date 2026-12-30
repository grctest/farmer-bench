# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `peach` through establishment, annual
prune/thin, any bearing harvest and sale, NAV and removal, then repeat into a
second year to prove age, history and block structure persist and
`assertStateInvariants` holds. Report technical support and economic viability
separately; never infer profitability from one seed.

**Verdict: conditional.** Technical support is present and repeatable; the
365-day year cannot produce a peach sale (by design), and the canonical opening
cannot even fund a 40-acre peach block without financing (F-01). Economic
viability is a multi-year capital play, not an in-year result.

No fixed-seed dispatcher run was executed in this pass; every number below is
arithmetic on published constants, not a runtime result.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| 365-day year ends with yearIndex 0 | pass | source-verified | `clock.ts:96-97` (`day = (daysElapsed % 365)+1`, `yearIndex = floor(daysElapsed/365)`) |
| Age is derived, not stored | pass | source-verified | `perennialBlockView:1604` `ageYears = yearIndex − establishedYearIndex + 1`; `perennialBlockFactor:1474` same arithmetic |
| History persists across years | pass | source-verified | `yieldHistory` is a persisted block array (≤4 entries, `MAX_BLOCK_YIELD_HISTORY = 4` at `perennial-blocks.ts:260`) |
| Structure persists across years | pass | source-verified | `structures[]` is part of `FarmState` and is only removed by `removeBlock` (`:1441-1443`) |
| `assertStateInvariants` validates the block | pass | source-verified | `invariants.ts:151` registers `assertCropAnimalCareState`; `invariants-extra.ts:582-600` validates `isPerennialCropId`, `isTrainingSystem`, `establishedDay` 1..365, `cropLoadPct` 0..100, `yieldHistory.length ≤ 4`, every score finite in 0..1 |
| Second-year age advances | pass | source-verified | at rollover `yearIndex` becomes 1; age = 2 < 3 → still `NOT_BEARING`; at year 2 age = 3 → bearing gate opens |
| Second-year prune guard persists | pass | source-verified | `lastPruneSeasonStartYear` survives rollover (`perennial-blocks.ts:60-79`, `:526-533`) |
| Repeatability of all pure helpers | pass | source-verified | factor noise is derived from `(seed, rngPhaseCoordinate(yearIndex,'night','perennial',field.id), day)` (`:1505-1512`); no wall-clock or random state |
| No cash/sale in the 365-day year | pass | source-verified | `harvestBlock` age gate (stage 5); only care costs and optional removal salvage post in year 0 |
| Secondary-year state survives a tick | pass | source-verified | every caller (`harvestBlock`, `pruneBlock`, `thinFruit`, `removeBlock`) returns a new state with the rest of the field preserved by spread; no consumer resets the block |

## Arithmetic reconciliation (source-derived, not runtime)

| Line | Value for a 40-acre peach block, `open_center` |
|---|---|
| Establishment | 40 ac × 1,500,000 ¢ = **60,000,000 ¢** |
| Training cost multiplier | 1.00 (open_center); 1.05 / 1.18 / 0.92 for the other three |
| Annual prune | 40 × 22,000 = **880,000 ¢** per season |
| Annual thin | 40 × 30,000 = **1,200,000 ¢** per crop year |
| Bearing-year gross at profile band | 40 × 15,000 lb × 50 ¢ = 30,000,000 ¢ (factor 1.0) |
| Bearing-year gross at factor ≈ 0.90 | ≈ **27,000,000 ¢** (grade US No. 1) |
| Unpruned + overloaded factor (worst case) | 0.917 × 0.85 × 0.8 × 0.97 ≈ 0.60 → `sample` → `QUALITY_REFUSED` |
| Years to first bearing | **3 crop years** (yearIndex 2) |
| Gross-payback years | `ceil(1,500,000 / 750,000) = 2` bearing years; with 52,000 ¢/acre/yr care the net is ≈ 2.5 bearing years, i.e. ≈ 5 crop years from establishment |
| Standard opening capital | 10,000,000 ¢ (`scenario.ts:80,766`), 50,000,000 ¢ short of an open_center 40-acre block (F-01) |

## Technical support vs economic viability

- **Technical support — partially functional.** All mechanics exist with a live
  caller and are independently verifiable from source: identity and catalog
  exclusion, establishment, training systems, crop load, pruning, bearing gate,
  yield factor, grade, sale, NAV, removal, alerts, observation and invariants.
  The gaps are reachability (F-01) and the post-harvest grade bypass (F-02).
- **Economic viability — capital / NAV play only.** A peach block cannot
  monetise in a 365-day run; the first harvest is in crop year 3. Establishment
  is 1,500,000 ¢/acre against 750,000 ¢/acre gross at bearing, and annual prune
  + thin care is 52,000 ¢/acre. Any positive return requires a multi-year
  horizon. One fixed seed would not establish profitability either way; this
  audit makes no profitability claim.

## Repeatability note

A two-year replay (yearIndex 0 → 1) is source-verifiable as persistent: the
block record, the prune season stamp, the bounded history and the structure row
all live on `FarmState` and are carried by the immutable state returns. No
step in the engine rebuilds or resets the block, and the `assertStateInvariants`
check runs after every state transition.

## Evidence classes

- source-verified: every row above; the reconciliation is arithmetic on published
  constants, not a runtime result.
- runtime-probed: none.
- committed-artifact: `tests/unit/engine/perennial-blocks.test.ts`; not re-run.
