# Stage 8 - Settlement and evidence: does a fixed-seed year show the value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Verdict: PARTIAL - cash is reachable through a sale and is the only real landing zone; NAV, receivables and buyer standing are not moved by the report. The mechanic is not cosmetic, but its tradable upside is capped and on seed 1 every announcement is bearish.**

## What was examined

- The full live-caller chain from `MARKET_REPORTS` to a settlement account (stage 3-7 docs).
- A pure-function fixed-seed probe of `reportStepBps` (stage 4): seed 1 gives -30/-34/-83/-91 bps.
- No full 365-day x 1,460-tick replay was run: the operator forbids the test suite for compute reasons, and this audit ran no simulation. Conclusions below are from the live-caller trace plus the pure-function probe.

## Landing zones, one by one

| Landing zone | Moved by the report? | Evidence |
|---|---|---|
| Cash | **Only via a later `sell_spot`** | `advanceMarketRhythmNight` posts no ledger entry; `sell_spot` -> `sellSpotLot` debits cash at the stepped quote (`markets-tool-sell-spot.ts#sellSpotToolEntries`, `markets.ts#sellSpotLot`) |
| Receivables | **No** | `sell_spot` settles to `cash`; `receivables` is only the deferred-channel parameter of `sellSpotLot` |
| NAV | **No** | `scoring.ts#computeNav` values inventory at `lot.valueCents` (book), and no report field enters NAV |
| Buyer standing | **Only via the sale**, not the report | `recordBuyerSale` runs on every spot sale; the report changes no standing |

## The decisive asymmetry

`sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` pays `min(bookValuePerUnit, gradeAdjustedMarketQuote)` for an ordinary lot. Harvest books value from the static catalog base (`crop-completion-harvest.ts#applyHarvestCompletion`, line 1465), so:

- a **favorable** report raises the quote toward or above book and pays **at most book** - often zero extra;
- an **unfavorable** report lowers the quote and pays **the lower quote** - the loss is fully passed through.

On seed 1 all four reports are unfavorable, so a lot held through any report day strictly loses sale value while held, and the persona's "sell just after a favorable announcement" never fires. The observation does at least show both legs: `buildSalesObservationSlices` publishes `netQuoteCentsPerUnit` (market) beside `spotQuoteCentsPerUnit` (settled, capped) with `enablingTool: 'sell_spot'`, so an agent can see when the cap binds.

## What works

- The announcement moves a live market price that the sale quote and settlement actually read.
- The applied-report ledger prevents double payment; notices are stable and deduped.
- Caller prices cannot override the engine quote.
- The agent can observe the post-report price and the report notice before selling.

## What is broken or missing

- **F1** - book-value cap makes the announcement edge asymmetric-negative (details in `06-finance-path.md`).
- **F2** - the day-210 livestock report has no settlement consumer.
- **F12** - seed 1 has no favorable announcement; the correct play is to sell before reports, contrary to the persona.
- **F15 (info)** - the committed counterfactual lens that carries this persona's name is a static price proxy, not a report-day test: `src/farmbench/runner/lifecycle-drivers-environmental.ts` `marketLens('report-day-announcement-farmer', 'market.corn price', 520, 310, ['informed','uninformed'])` (lines 718-744 and 1134-1137) patches corn to 520 vs 310 cents on a stocked lot and runs the sale steps. It never touches `MARKET_REPORTS`, `reportStepBps` or `advanceMarketRhythmNight`, so the committed evidence for this persona does not exercise the mechanic it is named after.
- **F3** - multi-year invariant cap (stage 5); outside the 365-day horizon but reachable through the CLI.

## How to fix

See `findings-and-fixes.md`. The highest-value change is F1: let the post-report market quote be the payable leg (or mark inventory NAV to a bounded market value) so a favorable announcement can actually pay. Second is F2/F15: either wire the livestock report and the persona lens to the real mechanic, or stop claiming the lens covers it.

## Evidence

- `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
- `src/farmbench/engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- `src/farmbench/engine/scoring.ts#computeNav`.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`marketLens`, persona spec).
- Fixed-seed probe: `bun -e` over `reportStepBps('1', ...)` -> -30/-34/-83/-91 bps (no test suite run).
