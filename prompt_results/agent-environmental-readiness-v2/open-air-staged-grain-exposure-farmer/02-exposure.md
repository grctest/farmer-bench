# Stage 2 — Exposure

Question: does `openAirExposureLossBu` apply the uncovered and vermin multipliers from persisted
stage state?

Docs first: `lat.md/crops.md#Yield and harvest` (harvest-to-inventory hand-off),
`lat.md/machinery-labor.md#Machinery, labor, and stores` (bin prep/bait is the only persisted
vermin-adjacent state, and it applies to structures, not staged lots),
`lat.md/crop-operations.md#Hauling and storage` (bin prep multipliers and spoilage authorities).

Verdict: **FUNCTIONAL BUT HARD-CODED** — the multipliers reach settlement, but never from state.

## What works (source-verified)

- `src/farmbench/engine/drying.ts#openAirExposureLossBu` (lines 560–595) computes
  `round(quantityBu * (1 - (1 - lossRatePerDay)^days) * prepMultiplier * coverMultiplier *
  verminMultiplier)`, validates quantity/days/rate and all three multipliers (0..3 via
  `assertSpoilageMultiplier`), and returns a safe integer ≥ 0.
- `src/farmbench/engine/drying.ts#OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5` (line 518) and
  `#OPEN_AIR_VERMIN_MULTIPLIER = 1.4` (line 520) are published constants.
- The production call site `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` staged branch
  (lines 683–695) passes both constants:
  `openAirExposureLossBu(input.lot.quantity, 1, 0.001, input.prepMultiplier,
  OPEN_AIR_UNCOVERED_MULTIPLIER, OPEN_AIR_VERMIN_MULTIPLIER)`.
- `src/farmbench/engine/market-system.ts` lines 646–650 derive `stagedOutdoor` from persisted lot
  state (no structure / unknown structure / capacity-unit mismatch) and lines 665–671 feed it to
  `grainNightShrinkLoss`. So the staged condition itself is state-derived; only the multipliers are
  not.
- The aliases `openAirSpoilageBu` / `openAirLossBu` (drying.ts lines 768–771) point to the same
  function, and `storageDecayBu` (lines 778–785) delegates to the storage-logistics authority — no
  divergent second formula.
- For a 100,000 bu dry staged lot the settled loss is
  `100000 * 0.001 * 1.5 * 1.4 = 210 bu` (0.21%/night), before the optional 1.25
  `storage_sensitive` multiplier in `grainNightShrinkLoss` (lines 749–756).

## What is broken or missing for an AI agent

1. **[High] Both multipliers are unconditionally forced.** The staged branch always passes 1.5 and
   1.4; there is no `covered` flag, tarp record, or vermin-control state on any lot, and no tool
   writes one (`grep` of `src/farmbench/tools` and `engine/state` finds none). `manage_storage
   action=bait` operates on a *structure* (`storage-logistics.ts#baitStoragePests` via
   `storage.ts` lines 2361–2378) and cannot reach an unstored staged lot. `wildlife.ts#rodent_control`
   targets field voles on standing crops, not staged grain. The agent can avoid exposure only by
   binning immediately; it can never make staging safe. (F1)
2. **No weather term.** `days = 1` and `lossRatePerDay = 0.001` are literals; the day's
   precipitation, RH and temperature (available via `weather.ts#dailyWeather` /
   `#weatherForStateRead`) never enter the staged loss. A rain night and a dry night are identical.
   The prompt's "rain night" premise is not represented. (F3)
3. **No staged-hours term.** Unlike wet lots (which carry `wetHoldingHours`), staged lots carry no
   exposure-hours clock. Every Night charges a whole day regardless of whether the lot was staged
   for one phase or twenty-four hours. (F3)
4. **Wet-clock precedence hides the staged branch.** `grainNightShrinkLossBase` checks
   `wetHoldingLimitHours !== undefined` (lines 671–682) **before** `stagedOutdoor` (lines 683–695),
   so a damp staged lot is priced as wet-bin (≈2.38%/night at 24 h) and never pays the uncovered or
   vermin multipliers. The prompt's "staged outdoor lots always pay both multipliers" holds only
   for *dry* staged lots; the agent cannot tell which branch will run. (F4)
5. **Constants are uncalibrated.** `WET_BIN_SPOILAGE_RATE_PER_HOUR`, `OPEN_AIR_UNCOVERED_MULTIPLIER`
   and `OPEN_AIR_VERMIN_MULTIPLIER` have no row in `src/farmbench/catalog/provisional.ts` and no
   calibration band (grep confirmed). They behave as provisional literals with no provenance. (F6)

## Exact fixes

- Add a persisted, bounded `stagedCover`/`stagedVerminControl` seam to `InventoryLotState`
  (`src/farmbench/engine/state/storage-state.ts` + `state/types.ts`) with a state invariant.
- Add a tool action (e.g. `manage_storage action=cover_staged` with `lotId`, `covered: true`,
  optional pest-control spend) in `src/farmbench/tools/registry/storage.ts#storageToolEntries`,
  priced like `BIN_PREP_COST_CENTS` / `STORAGE_PEST_BAIT_COST_CENTS`, and persisted across save/load.
- In `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` staged branch, pass
  `coverMultiplier = covered ? 1 : OPEN_AIR_UNCOVERED_MULTIPLIER` and
  `verminMultiplier = verminControlled ? 1 : OPEN_AIR_VERMIN_MULTIPLIER` from state, never from
  caller-supplied numbers; keep the 0..3 guards.
- In `src/farmbench/engine/market-system.ts` night block, thread `weatherForState(...)` precipitation
  and RH into the staged rate and a persisted `stagedHours` clock into `days` (F3).
- Register the rate and multipliers in `src/farmbench/catalog/provisional.ts` with calibration bands.

Evidence: source-verified. No runtime dispatcher probe was run.
