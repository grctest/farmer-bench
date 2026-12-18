# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the re-quote landing in cash,
receivables, NAV or buyer standing, or is the shock cosmetic?

**Verdict: REAL ON THE INPUT SIDE WHEN A SHOCK IS INJECTED, ABSENT IN A
--seed 1 SEASON, AND NEVER ON THE SALE SIDE.** A shocked order posts a larger
cash debit and moves supplier standing; fuel burn pays the shocked diesel
price. No shock in a seed-1 season reaches any of those paths, and no sale
receivable or output NAV ever moves.

## Expected from the docs

- `lat.md/finance.md`: every money movement is a balanced posting; NAV and
  scoring read the same ledger.
- `lat.md/events-markets.md`: shocks re-quote inputs; records expire.
- `lat.md/enterprise-economics.md`: sale paths resolve one settled lot value and
  caller prices cannot override them.
- `lat.md/scoring.md`: NAV is the single source of truth, with both holding and
  forced bases.

## What works (source-verified)

- `src/farmbench/engine/input-market.ts#placeInputOrder` posts the shocked
  `costCents` as `prepaid_expenses` debit / `cash` credit (lines ~921–933) and
  settles supplier standing through `withSupplierSettlementStanding`.
- `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure` refunds
  rationed pending orders with the matching `cash` / `prepaid_expenses` entry,
  so a started shock cannot leave the farm having paid for undelivered units.
- Fuel burn and refuel price through
  `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`, which reads active
  shocks; work-order fuel posts the resulting cents.
- Notices `SUPPLY_SHOCK_STARTED`/`SUPPLY_SHOCK_EXPIRED` are once-keyed by record
  id and map to `get_input_market` in
  `src/farmbench/engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE`).

## Fixed-seed probes (runtime-probed)

- `order_input` 10 fertilizer units, seed 1: without shock
  `cashDelta: -495`; with the fertilizer record `cashDelta: -891`,
  `unitPriceCents 99`, supplier standing `50 → 51`.
- `refuel` 1,000 L under a fuel shock: 185,250 cents charged (versus 128,250
  unshocked); `order_input` diesel 1,000 L under the same shock: 540 L for
  97,200 cents.
- `get_market_prices` with and without active shocks: identical payload.
- `adviceTopicTruth('supply_shock')`: 460 with and without a fuel shock.
- `advanceSupplyShocks` on seed 1: no record in year 0, so none of the above
  settlement paths is reached in a 365-day `--seed 1` season.

## Evidence from the committed artifacts

- `docs/reference/scripted-year-baseline.json` `lensCounterfactuals[59]` for
  `supply-shock-pricing-farmer`: `seed: "3"`, `metric: "cash"`,
  `deltaCents: 13948`, `carefulHash:
  40543c6b…cf58b`, `controlHash: 1380e027…36d936`, `pass: true`. The lens spec
  is `src/farmbench/runner/lifecycle-drivers-environmental.ts` line 1149:
  `marketLens('supply-shock-pricing-farmer','market.corn price',560,300,
  ['short-supply','oversupply'])`, and `marketLens` (line 718) only transforms
  `market.corn pricesCents` and stocks a synthetic corn lot. No supply-shock
  record, multiplier or rationing is involved.
- The three committed reference attempts are all unprofitable
  (`docs/reference/scripted-year-baseline.json`, seeds 1/2/3).

## Gaps

- **S1 (High):** the 365-day canonical season contains no shock, so there is
  no end-to-end settlement evidence at the default seed.
- **S5 (Medium):** no sale receivable, buyer standing on the sale side, or
  output NAV is ever shock-affected.
- **S7 (Medium):** the committed persona lens measures a corn-price proxy and
  would pass even if every supply-shock function were deleted. It therefore
  cannot detect a regression in this lens.
- **S9 (Medium):** the persisted input stock seam
  (`src/farmbench/engine/state/types.ts` `inputMarket` at line ~314) is read by
  `placeInputOrder` (line ~677) and `inputMarketQuote` (line ~138) but written
  by no live code. Probe: injecting `inputMarket: {stock: 0, reputation: 50}`
  makes `order_input` return `STOCK_OUT`, but a normal run never has the seam,
  so stock never depletes and the market cannot become scarce outside the
  shock cap. The `reputation` field is likewise uncoupled from the live
  `state.reputation` authority.

## Fixes

1. Ship a shock-bearing fixed seed (or a guaranteed annual shock) and add a
   reference/lens pair that injects `createSupplyShockRecord` in the careful arm
   and no record in the control arm, then assert a positive cash/NAV delta
   (S1, S7).
2. If output shocks are intended, apply the multiplier in `spotQuoteForLot`
   and carry the effect into receivables; otherwise stop claiming sale
   re-quotes (S5).
3. Deplete `inputMarket.stock` on purchase and replenish on delivery (or delete
   the seam and its invariant) and bind supplier standing to
   `state.reputation` (S9).
