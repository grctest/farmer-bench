# Stage 4 — Forage sale

Question: call `sell_forage` through the dispatcher; is the engine quote authoritative and
is a caller price rejected?

## What works

- `sell_forage` is registered in the markets registry (`src/farmbench/tools/registry/markets.ts:697-908`),
  phase `M/A/E`, and dispatches like any tool.
- It validates product (`hay`/`silage`), positive quantity and lot existence
  (`:708-748`), then runs the shared gates: lot consumption/hold block, lien guard,
  contract review, wet-bale combustion risk (`:749-795`).
- The price is engine-derived: catalog base × RFV factor × (1 − storage loss)
  (`:796-824`), passed through `settledLotPriceCents`, then a certification premium
  (`:854-868`), and settled by `sellSpotLot` with cash proceeds (`:869-884`).
- Caller price marks are ignored and echoed: `ignoredArgs` lists `FINISHED_GOOD_PRICE_ARGS`,
  `IGNORED_SALE_PRICE_ARGS` and `grade` (`:896-903`), and the description states
  "Caller-supplied prices are ignored" (`:705`).
- A committed scenario sells hay through this exact tool:
  `src/farmbench/runner/scripted.ts:915-935` (100 kg hay, 10,000c book) with the step in
  `docs/reference/scripted-year-baseline.json:331`.

## Gaps

- The lot is chosen by exact id or first product match (`:732-737`); there is no ranking
  or listing of candidate lots, and the observation that should list them is pruned
  (see stage 1).
- Only `hay`/`silage` are accepted; other baled byproducts must use `sell_bulk_lot`
  (stage 6), so two outlets price similar kg lots differently.
- Book value caps the payable (`settledLotPriceCents` pays
  `min(book-derived per-unit, grade-adjusted market)`), so a lot booked below its market
  quote cannot realize the quote. For hay this is partly mitigated because a resolved RFV
  test revalues the book lot too (`forage.ts:917-937`).

## Fix

- Have the tool return the ranked candidate lots (id, quantity, tested RFV, quote,
  spoilage) when `lotId` is omitted, instead of silently picking the first.

Evidence: source-verified (`markets.ts`, `market-sale-paths.ts`); committed-artifact
(`scripted.ts`, `scripted-year-baseline.json`).
