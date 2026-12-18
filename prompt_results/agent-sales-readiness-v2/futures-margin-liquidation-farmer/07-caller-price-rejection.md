# Stage 7 — Caller-price rejection

Is a caller-supplied entry or mark price rejected in favour of the engine close?

## What the docs promise

`lat.md/events-markets.md`: all paths derive from persisted market state rather than
caller input, so a forged quote cannot move cash; the curve row is the same
`futuresMarkPriceCents` quote the Night marks and `close_position` settles. `lat.md/tool-domains.md`
(Ignored argument policy): every declared tool argument is honoured, echoed in the result
data, or rejected with `unsupportedArgs`; "acceptance is only honest when the discarded
value is returned to the caller".

## What the code does

- `buy_futures` reads `crop`, `deliveryDay`, `qty`/`quantityBu` and `side`; it prices the
  entry with `futuresQuoteCents` and never reads a price argument
  (`src/farmbench/tools/registry/markets.ts#buy_futures`).
- `close_position` prices with `futuresMarkPriceCents`; it reads only `positionId`/
  `position` (`markets.ts#close_position`).
- `roll_futures` prices both legs with the engine quotes
  (`advanced-systems.ts#roll_futures`).
- `get_futures_curve` and `get_futures_positions` are read-only projections.

So no caller price can move futures settlement. That half is solid.

## What is broken

1. **A caller price is advertised on `buy_futures` and silently discarded.**
   `priceCentsPerBu` is in the provider schema (generated from the word "price" in the
   description), but the handler never reads it and returns no `ignoredArgs`. Seed-1
   dispatcher probe:

   ```
   buy_futures {crop:'corn', qty:100, side:'long', priceCentsPerBu:1}
     => OK | ignoredArgs: null | margin 3,704 (engine quote)
   ```

   `validateToolArgs` also returns `ok: true, ignoredArgs: []` for this call: the
   boundary's `unsupportedToolArgs` treats every key in `ECHOED_SOURCE_ARG_KEYS` as
   acceptable without checking that the handler actually echoed it
   (`src/farmbench/runner/tool-validation.ts`, lines 134–160). The policy is documented
   but not enforced. (F7.)

2. **Other declared-but-ignored filters on the curve.** `days`, `fromDay`, `toDay`,
   `limit`, `yearIndex`, `zone_id` and `structure_id` validate against
   `get_futures_curve` and are ignored by the handler, with no echo. `deliveryDays`, the
   one key the handler reads, is rejected by the schema. (F5.)

3. **`deposit_futures_margin` takes a caller amount, which is legitimate** (it is cash
   the caller chooses to move, checked against `state.finance.cashCents`), but the
   amount is not in the advertised schema (stage 3/F4). That is the opposite defect: a
   legitimate caller input is hidden.

## What works

- Entry, mark, exit, roll, expiry and liquidation all use engine-derived quotes.
- `get_futures_curve` and `get_futures_positions` are read-only.
- No futures handler reads a price argument; the price keys reach only the boundary
  schema, not settlement.

## Fix

- Remove `priceCentsPerBu`/`price_basis` from the `buy_futures` provider schema, or echo
  them in `ignoredArgs`.
- Make `unsupportedToolArgs` verify the echo: if a key is in `ECHOED_SOURCE_ARG_KEYS`
  the handler result must actually contain it in `ignoredArgs`, otherwise reject with
  `unsupportedArgs`.
- Give `get_futures_curve` a closed schema with `deliveryDays` and no unread filters.
- Give `deposit_futures_margin` a closed schema with `positionId` and `amountCents`.
