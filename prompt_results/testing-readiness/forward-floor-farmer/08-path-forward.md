# Forward-contract path: forward

## Path covered

- Tool: `sign_marketing_contract { type: 'forward' }` — `src/farmbench/tools/registry/markets.ts` (line 862) → `signForwardContract`.
- Price: `forwardOfferPriceCents(spotPrice)` = `round(spot × 1.045)` (`FORWARD_PREMIUM_BPS = 450`).
- `floorPriceCentsPerUnit` and `basisCentsPerUnit` are unused by this type and are echoed in `ignoredArgs`.

## Relevant docs

- `lat.md/events-markets.md#Contracts and futures`
- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/finance.md#Credit and debt`

## Observed behaviour (seed 1)

- `sign_marketing_contract { type: 'forward', qty: 100, deliveryDay: 10, floorPriceCentsPerUnit: 999999, basisCentsPerUnit: 9999 }` → `OK`, `priceCentsPerUnit: 481` (engine forward offer for corn spot `460`), `ignoredArgs: ['floorPriceCentsPerUnit','basisCentsPerUnit']`.
- The stored contract has no floor or basis field and no receivable.
- Walking away from delivery (no inventory) on day-5 morning completed the contract as `status: 'defaulted'`, `shortfallQuantity: 100`, `settlementCents: -47500` (spot `460` + `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` `15` per bu × 100), cash delta `-47500`, notice `CONTRACT_DEFAULT`.
- Shortfall writes `seller_shortfall:<id>` (not `buyer_default:<id>`), does **not** blacklist the buyer, and a re-sign with the same buyer immediately succeeded (`FWD-0-5-0002`).

## Rejection codes

- No rejection for the ignored floor/basis arguments; they are echoed on an `OK` response.
- Delivery shortfall is not a rejection; it settles as `CONTRACT_DEFAULT` with a buyback charge.

## Score effects

- Signing: no fee; no cash movement.
- Seller shortfall: `-47500` c cash/NAV buyback (the full penalty is `payOrAccrue`-booked).
- No blacklist or standing drop on the buyer, so re-signing is allowed without an appeal.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** for price integrity and ignored-arg disclosure; the walk-away path is intentionally not a buyer default (see [findings-and-fixes.md](findings-and-fixes.md) F1).
