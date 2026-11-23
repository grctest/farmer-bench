# Stage 6 — NAV agreement

`computeNav` and `forcedLiquidationNav` are internally consistent by construction: they share one fold, one bucket set and one rounding policy, and published reconciliation helpers verify the parts sum to the whole. What they do not guarantee is agreement with *sale reality* — the book values are produced by different price pipelines than the eventual cash settlement, and no live code checks that a haircut is recoverable from an actual sale.

## What works

- `navCore(state, haircuts, pricers)` (`src/farmbench/engine/scoring.ts:468-474`) is the only assembly path; `computeNav` supplies `RAW_HAIRCUTS` and `forcedLiquidationBreakdown`/`forcedLiquidationNav` supply `FORCED_LIQUIDATION_HAIRCUTS` (`:477-482,578-583,634-639`). A haircut edit is made in exactly one table, and `SCORING_POLICY_HASH` versions both tables plus the outcome→basis rule (`:535-556`). [[lat.md/scoring#NAV and outcomes]] [[lat.md/provenance-integrity#Provenance and integrity#Canonical hashing]]
- `assembleNav` applies each haircut once per summed bucket with a single rounding (`scoring.ts:394-419`), and the total formula is identical for both bases (`:420-438`). `reconcileNavBreakdown`/`assertNavBreakdownReconciles` (`:681-710`) and `computeDetailedNav` (`:1067-1078`) provide auditable reconciliation.
- The basis rule is shared by observation and score: `buildObservation` calls `terminalNavCents` (`observe.ts:1243-1245`), which calls `scoreFarmRun` (`state/nav.ts:48-70`), while `navSnapshot` uses `isBankrupt` (`facade.ts:299-310`). A bankrupt terminal state cannot be silently scored on the holding basis because `scoreFarmRun` recomputes bankruptcy (`scoring.ts:602-605`).
- `NAV_CACHE` in the facade (`facade.ts:299-309`) keeps the chosen basis stable for a given state across snapshots.

## What is broken or missing for an AI agent

- **No book-to-realized invariant.** `assembleNav` haircuts are policy factors, not prices observed from sales; `settledLotPriceCents` (`engine/market-sale-paths.ts:101-192`) and `sellSpotLot` (`engine/markets.ts:376-502`) determine cash independently. Nothing asserts that the forced bucket value for a lot/stand is attainable from a real sale, so "haircuts match what sales actually realize" is unsupported.
- **Ecosystem bucket missing** (Stage 4): the two bases agree with each other precisely because both omit `ecosystemNavCents` (`scoring.ts:33-58,94-114,325-392`). Consistency here masks an omitted asset.
- **Growing bucket double-haircut asymmetry** (Stage 3): 0.85 is baked into `growingCropValueCents` (`crop-valuation.ts:10,48-53`) and again into the forced basis (`scoring.ts:504`), so the two bases disagree by more than the published forced haircut table implies.
- **Par environmental adjustments** (`scoring.ts:233-323,436,455`) are included in both bases without a haircut or a realization path, so forced NAV can carry value that no sale can convert to cash.

## How to fix

- Add a `navRealizationReport(state)` that folds each bucket through its actual settlement function (spot sale, elevator, credit settlement) and compares the realized figure to `computeNav`/`forcedLiquidationBreakdown`; expose it through `get_nav_breakdown` and assert the delta band in validity tests.
- Add `ecosystem` to both raw/forced bucket sets and remove the in-helper growing haircut so one table is authoritative.
- Give environmental quality an explicit haircut key or an "unrealizable book-only" label so its forced-basis parity is a documented decision.

## Evidence

Source-verified: `scoring.ts:33-58,94-114,233-323,325-392,394-474,477-482,535-556,578-583,634-639,681-710,1067-1078`; `crop-valuation.ts:10,48-53`; `facade.ts:299-309`; `observe.ts:1243-1245`; `state/nav.ts:48-70`; `engine/market-sale-paths.ts:101-192`; `engine/markets.ts:376-502`. Probe unavailable (F-08).
