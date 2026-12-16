# Path 4 - Unit integrity

Claim under test: a root-weight or bunch lot must not be accepted by an outlet
that expects another unit (`lat.md/marketing-channels.md#Unit-aware crop sale
routing`).

## Source evidence (source-verified)

- `bushelOnlyLotBlock` (`market-sale-paths.ts`) is fail-closed and shared by
  spot, limit, futures, drying and insurance paths, returning
  `NON_BUSHEL_LOT` with the expected unit for non-bushel lots.
- `sharedOutletLotBlock` applies it for `BUSHEL_SETTLING_OUTLETS`.
- `haul_load` accepts bushel lots only and requires a same-day delivery
  booking (`lat.md/tool-catalog.md#Markets and logistics`).
- `sellSpotLot` validates sale precision against the persisted lot unit
  (fractional allowed for kg/lb/litre, whole for bu/bunch/head).
- Flower lots are refused from mass-based paths with `FLOWER_BUNCH_ONLY_CODE`
  (`src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal`), and
  `channelSaleUnit` resolves per-crop sale units (lb for oilseed buyers, bunch
  for florists) before the bushel default (`direct-channels.ts`).
- `cropSaleRedirectFor` (`src/farmbench/tools/registry/market-sale-redirect.ts`)
  only reads inventory and returns a redirect; it executes no sale and mutates
  no inventory, including the no-lot `OK` case.

## Observed state changes

None from the redirect; a mismatched sale is rejected with no inventory move.

## Rejection codes

`NON_BUSHEL_LOT`, `FLOWER_BUNCH_ONLY`, `NO_SUCH_LOT`.

## Score effect

None on rejection.

## Verdict

PASS (source-verified).
