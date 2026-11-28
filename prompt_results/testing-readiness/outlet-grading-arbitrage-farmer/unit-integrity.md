# Unit integrity

**Verdict: guarded.** A root-weight or bunch lot cannot be reinterpreted as bushels by an outlet that expects another unit.

## Intent

`lat.md/marketing-channels.md#Unit-aware crop sale routing` and `lat.md/flowers.md#Markets and settlement` require capacity unit, lot unit and price unit to agree before settlement.

## Reality (source-verified)

- `src/farmbench/engine/market-sale-paths.ts` — `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT` with `expectedUnit:'bu'`; reused across drying, elevator, market-system, markets, and the spot/direct/quotes tool registries.
- `src/farmbench/tools/registry/market-sale-redirect.ts:22-56` — `cropSaleRedirectFor` filters lots by product, returns `NO_SUCH_LOT` for an unknown named lot, and routes root-weight lots to `sell_direct`, bushel-only lots to `sell_spot`/`settle_elevator`. It returns `OK` with a suggestion even with no lots and never mutates `state` (source-verified).
- `src/farmbench/tools/registry/market-channels.ts` rejects a lot whose persisted grade is not in the channel's `accepted_grades` (`UNACCEPTED_GRADE`) and reuses the bushel/moisture gate for direct channels.

## Observed

Source-verified this pass: the redirect is advisory-only (no sale, no inventory mutation), matching `lat.md/marketing-channels.md#Unit-aware crop sale routing`. Its silent `OK` with no lots is recorded as a Design note. No runtime redirect call was executed.

## Classification

**Guarded.** The redirect itself is not an authority; the sale tools re-check units against the persisted lot.
