# Findings and fixes — open-air staged-grain exposure farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| G-01 | High | Uncovered/vermin multipliers are dead constants; ledger calls helper with defaults | OPEN | 2,4 |
| G-02 | Medium-High | No persisted staged-lot cover/hours state or covering tool | OPEN | 1,2,5 |
| G-03 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| G-04 | Low | Wet-bin spoilage uses flat 24 h rather than hours since binning | OPEN | 3 |

## G-01 — High — Dead exposure multipliers (OPEN)

- **Evidence [source-verified]:** constants at `drying.ts:190,192`; the only Night call passes four arguments (`drying.ts:323-328`), so `coverMultiplier`/`verminMultiplier` default to 1. No other caller supplies them.
- **Evidence [runtime-probed]:** 10,000 bu → 10 bu default vs 21 bu with (1.5, 1.4); `grainNightShrinkLoss` returned 10 bu.
- **Fix:** carry cover/vermin state into `GrainNightShrinkInput` and pass both multipliers into `openAirExposureLossBu`.

## G-02 — Medium-High — No staged state (OPEN)

- **Evidence [source-verified]:** `stagedOutdoor` is derived from storage linkage (`market-system.ts:400-404`); `InventoryLotState` has no staging/cover fields (`state/storage-state.ts`); no staging tool in `tools/registry/`.
- **Fix:** add `stagedOutdoorSinceDay`/`stagedCover`, stamp at harvest, publish in storage read, and add a covering action.

## G-03 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** no matching id among 134 lens ids (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** staged-vs-covered/quick-bin seed-1 lens with NAV assertion.

## G-04 — Low — Flat wet-bin hours (OPEN)

- **Evidence [source-verified]:** `drying.ts:336` uses one day; readout uses 24 h (`:951`).
- **Fix:** persist `binnedAtTick` and use elapsed hours.

## Now resolved (verified in current source)

- **"Exposure multiplier that never reaches the shrink ledger is a finding"** — this suspicion **does** reproduce and is carried as G-01 (not resolved).
- **"Wet-bin spoilage applies per hour"** — resolved: `wetBinSpoilageBu` is hourly and shared by readout and Night (`drying.ts:202-229,332-343,948-959`).
- **"Night writer posts the loss once and regrades"** — resolved (`market-system.ts:419-469`).
- **"Storage readout exposes moisture/hours"** — resolved for stored lots (`observe-views-slices.ts:157-196`); the staged-specific gap is G-02.

## Recommended fix order

1. G-01 + G-02 (price and expose cover), 2. G-03 (counterfactual), 3. G-04 (hourly precision).
