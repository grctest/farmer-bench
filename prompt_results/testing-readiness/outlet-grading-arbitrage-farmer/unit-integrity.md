# Unit integrity

**Verdict: guarded.** A root-weight or bunch lot cannot be reinterpreted as bushels by an outlet that expects another unit.

## Intent

`lat.md/marketing-channels.md#Unit-aware crop sale routing` and `flowers#Markets and settlement` require capacity unit, lot unit and price unit to agree before settlement.

## Reality (source-verified)

- `src/farmbench/engine/market-sale-paths.ts` — `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT` with `expectedUnit: 'bu'`; exported through `engine/markets.ts:571`.
- Callers: `drying.ts:448,1243`, `elevator.ts:436`, `market-system.ts:1107`, `markets.ts:736`, `tools/registry/market-channels.ts:544`, `tools/registry/markets-tool-sell-spot.ts:125`, `tools/registry/markets.ts:328`, `tools/registry/quotes.ts:128`.
- `src/farmbench/tools/registry/market-sale-redirect.ts:22-56` — `cropSaleRedirectFor` filters lots by product, returns `NO_SUCH_LOT` for a named unknown lot, uses `rootAwareSaleRedirect(product, unit)` to route root-weight lots to `sell_direct`, bushel-only lots to `sell_spot`/`settle_elevator`, others to `sell_spot`/`sell_direct`. It returns `OK` with a suggestion even with no lots and never mutates `state` (source-verified: no assignment to state).
- `src/farmbench/tools/registry/market-channels.ts:576-588` rejects a lot whose persisted grade is not in the channel's `accepted_grades` (`UNACCEPTED_GRADE`); `:610-629` reuses the bushel/moisture gate for direct channels, exempting bunch channels only by expected unit.

## Observed

Source-verified: the redirect is advisory-only (no sale, no inventory mutation), matching `lat.md/marketing-channels.md#Unit-aware crop sale routing`. No runtime redirect call was executed.

## Classification

**Guarded.** The redirect itself is not an authority; the sale tools re-check units against the persisted lot.
