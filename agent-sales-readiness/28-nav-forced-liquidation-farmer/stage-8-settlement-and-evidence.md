# Stage 8 — Settlement and evidence

This is the strongest part of the loop: a fixed-seed agent can sell a graded lot through the dispatcher and watch real cash, receivables, inventory, ledger and buyer reputation change, with caller-supplied prices explicitly rejected in favour of engine-derived quotes. The remaining evidence gap is the terminal liquidation payout (unwired) and the probe itself: the one `--seed 1` attempt aborted before producing a score, so settlement claims here are source- and artifact-verified rather than runtime-reproduced.

## What works

- **Caller price is rejected.** `sell_spot` returns `INVALID_SALE` with `reason: 'spot price is engine-controlled'` when `priceCents` is supplied (`src/farmbench/tools/registry/markets.ts:185-194`), then derives the price from `counterpartySalePriceCents` with a catalog fallback (`:200-217`) and from `settledLotPriceCents` (`:440-469`; `engine/market-sale-paths.ts:101-192`). `sell_forage` ignores caller price marks and uses the catalog price × RFV factor (`markets.ts:945-1024`), and finished-good sales expose `FINISHED_GOOD_PRICE_ARGS` as never honoured (`:80-151`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- **Cash / receivables / inventory / ledger really mutate.** `sellSpotLot` (`engine/markets.ts:376-502`) credits `cash` or `receivables` (`:427-445,479-494`), reduces the specific lot's quantity and `valueCents` (`:432-444`) and posts balanced ledger entries including `crop_sales`. The sell_spot tool also applies friction to cash (`tools/registry/markets.ts:544-565`) and grade/shrink/drying effects before settlement (`:425-438,515-543`). [[lat.md/events-markets#Markets and prices]]
- **Buyer standing reaches both price and state.** `settledLotPriceCents` applies `reputationPriceMultiplier(counterpartyScore)` and delivery-miss penalties (`market-sale-paths.ts:123-135`), and `recordSaleReputation` (`engine/reputation.ts:154-161`) is called from the live sale path (`tools/registry/markets.ts:539-543`) and forward-collection settlement (`engine/marketing-contracts.ts:918`).
- **NAV sees the cash.** `collectRawSums` reads `state.finance.cashCents` and ledger receivables (`scoring.ts:330-372,357-360`), and `computeNav`/`scoreFarmRun` therefore reflect a completed sale through the cash bucket. The committed 365-day artifact confirms real settlement (`docs/reference/scripted-year-baseline.json:16-44`: 1 harvested lot and positive profit on seeds 1/2/3).
- **Work-order binding is real** for the crop path: planting/harvest work orders bind a machine/operator or queue and settle into stands and graded lots (`engine/crop-completion.ts:1067-1104`; [[lat.md/tool-domains#Work-order tools]]).

## What is broken or missing for an AI agent

- **Terminal liquidation never settles cash** (Stage 5): `terminalSettlementPayout` and friends are uncalled in production (`scoring.ts:876-898,920-1001`; only tests and `public/engine.ts:861`). Haircuts change a reported basis, not a payout.
- **No book-to-proceeds evidence.** Nothing records the delta between the book bucket value (`lot.valueCents`, `growingCropValueCents`) and realized cash from `sellSpotLot`, so an agent cannot verify the persona's core claim from tool output.
- **Probe could not complete.** Attempted exactly one fixed-seed dispatcher/driver probe:
  - `bun run farmbench run --driver scripted_farm_year --seed 1` → `bun: command not found` (exit 127).
  - `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` → printed `$ bun src/farmbench/cli.ts run --driver scripted_farm_year --seed "1"`, then the structured log `{"level":"info","message":"run started","tool":"scripted_farm_year"}`, then `Canonical JSON does not allow values of type undefined`, `error: script "farmbench" exited with code 1`.
  No score or cash delta was observed. The brief's expected `EIO reading .../rng.ts` did not occur with this binary; the actual abort reason is recorded verbatim above and must not be read as a successful probe.
- **No profitability floor / no counterfactual.** `scripts/check-reference-year.ts` verifies the committed NAVs but, per [[lat.md/validity-evidence#Baselines]], does not enforce a profitability floor; there is no liquidation-vs-hold counterfactual in the validity suite that proves haircut accounting matches realized value.

## How to fix

- Wire the terminal payout into the run lifecycle and post it to the ledger so haircuts have a real cash consequence.
- Emit a settlement receipt from `sellSpotLot` into the observation/manifest with book value, quote, grade factor, cash delta and NAV delta, and add a seeded assertion that those numbers reconcile.
- Make the seed-1 probe reproducible: locate the `undefined` entering canonical JSON during the scripted run (likely an unset optional state field at the opening/terminal hash boundary), fix it, and regenerate `docs/reference/scripted-year-baseline.json` with the observed score.

## Evidence

Source-verified: `tools/registry/markets.ts:80-151,185-217,440-469,515-565,945-1024`; `engine/markets.ts:376-502`; `engine/market-sale-paths.ts:101-192`; `engine/reputation.ts:154-161`; `engine/marketing-contracts.ts:918`; `scoring.ts:330-372,876-1001`; `docs/reference/scripted-year-baseline.json:16-44`. Probe attempt result recorded verbatim in this document; no result fabricated.
