# Sale redirect is inert

## Scope

The unit-aware crop sale redirect (`cropSaleRedirectFor`) must not execute a sale, mutate inventory, or change cash/NAV.

## Docs

- `lat.md/marketing-channels.md#Unit-aware crop sale routing` (line 133) and `#Crop sale redirect` (line 145): "The redirect is advisory only: it executes no sale and mutates no inventory, and it returns `OK` with a spot/direct suggestion even when there are no lots, leaving the final unit check to the sale tool."

## Source

- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` (line 67) is a pure reader over `state.inventory` and the markets catalog; it returns a `CropSaleRedirect` payload.
- `src/farmbench/tools/registry/markets.ts:1436` is the only caller: when `sell_product` is asked for a crop product or harvest lot, it returns `VALIDATION_ERROR` (with redirect) or `NO_SUCH_LOT` (with redirect) and hands the caller's original `state` back untouched.
- No settlement/ledger call is reachable from `cropSaleRedirectFor`.

## Runtime evidence (seed 1)

`sell_product({ product: 'corn', quantity: 100 })` on an opening state with no corn lot:

| Field | Value |
|---|---|
| `ok` | `false` |
| `code` | `VALIDATION_ERROR` |
| `data.code` | `OK` |
| `data.reason` | `crop products are sold through the crop-sale tools` |
| `data.redirect` | `['sell_spot', 'sell_direct']` |
| `stateUnchanged` | `true` |
| `navDelta` | `0` |

## Rejection codes

- `VALIDATION_ERROR` with a redirect payload when the product resolves to a crop or harvest lot.
- `NO_SUCH_LOT` when a named `lotId` does not match an inventory lot for that product.

## Verdict

**PASS.** The sale redirect is a pure advisory response. It never moves inventory, cash or NAV.