# Unit integrity

Design: `lat.md/marketing-channels.md#Unit-aware crop sale routing` - a lot's unit must
match the outlet; a bunch must never be read as a bushel or a ton.

## Source evidence

- `bushelOnlyLotBlock` / `bushelOnlyCropBlock`
  (`src/farmbench/engine/market-sale-paths.ts:287-320`) return `NON_BUSHEL_LOT` for
  flower/ornamental lots, with expected unit `bu`. `assertBushelOnlyLot`
  (`market-sale-paths.ts:323-333`) is the throwing form.
- `sell_spot` rejects flower crops before quoting (`markets-tool-sell-spot.ts:135-146`)
  and non-bushel named lots (`markets-tool-sell-spot.ts:147-155`).
- `sell_direct` resolves the channel's declared unit and rejects a named lot in the
  wrong unit with `UNIT_MISMATCH` (`market-channels.ts:628-666`), including the
  "ornamental bunches cannot enter a non-flower channel" check.
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
  (`market-sale-redirect.ts:22-56`) is a pure read: it filters inventory, never writes,
  and routes bushel lots to `sell_spot`/`settle_elevator`, weight/root lots to
  `sell_spot`/`sell_direct`, and echoes a named missing lot as `NO_SUCH_LOT`.

## Observed behaviour

`markets.ts#sellSpotLot` validates sale precision per lot unit
(`lat.md/marketing-channels.md:133`), so a fractional weight lot remains sellable while
a bushel/bunch lot stays whole.

## Result

PASS. Unit gates are shared and fail closed; the redirect mutates nothing. No finding.
