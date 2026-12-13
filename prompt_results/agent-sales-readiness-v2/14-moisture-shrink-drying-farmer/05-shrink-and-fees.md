# Stage 5 - Shrink and fees: `elevatorScaleShrink` and `elevatorDryingFeeCents` into the ticket and cash

## What the loop needs

Delivered wet bushels should be paid on shrink-adjusted bushels, the drying charge should leave cash (or receivables), and the same catalog rate should price every outlet.

## Source trace

`src/farmbench/engine/elevator.ts#elevatorScaleShrink` callers:

| Caller | Rate used | Reaches cash |
| --- | --- | --- |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts:553` | catalog midpoint | yes - `paidQuantity` into `sellSpotLot` |
| `src/farmbench/tools/registry/logistics.ts:1665` (`settle_elevator`) | catalog midpoint | yes - `settlement.paidQuantityBu` into `sellSpotLot` |
| `src/farmbench/tools/registry/community.ts:696` (co-op delivery) | catalog midpoint | yes - `conformingBushels` into `sellSpotLot` |
| `src/farmbench/tools/registry/community.ts:1066` (neighbour sale) | catalog midpoint | folded into price, `paidQuantity = quantity` |
| `src/farmbench/engine/marketing-contracts.ts:1220,1230` (forward delivery) | catalog midpoint | yes - `paidQuantity` into `sellSpotLot` |
| `src/farmbench/engine/market-system.ts:1663` (Night/limit-order terms) | catalog midpoint | yes - terms consumed by Night settlement |

`src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` callers:

- `markets-tool-sell-spot.ts:539` - catalog midpoint (or `null`).
- `logistics.ts:1655` - **hard-coded `8`**.
- `community.ts:707`, `1077` - catalog midpoint.
- `marketing-contracts.ts:1247` - catalog midpoint.
- `elevator.ts:647` via `elevatorBuyerAlternatives` - buyer term (ranking preview).
- `market-system.ts:1655` uses `commercialDryingFeeCents` with the midpoint schedule.

Cash proof: `src/farmbench/engine/markets.ts#sellSpotLot` computes `grossRevenueCents = paidQuantity * price`, `revenueCents = gross - dryingFeeCents`, credits `cash` with `revenueCents` and debits `storage` with the drying fee (lines ~1039-1091). Inventory is reduced by the full delivered quantity, which is the correct shrink semantics.

## What works

- Shrink and drying both reach cash on every settlement outlet, with inventory consumed at gross delivered bushels.
- A lot dried at home carries `dryingFeePaidCents`, and `settle_elevator` credits it against the elevator charge (`logistics.ts:1643-1660`) so drying cannot be billed twice.

## What is broken or missing

- **Rate drift (F-14-03, High).** `settle_elevator` passes `8` cents/bu/point while the catalog for wheat is 4-6 and for corn 4-8 (midpoint 5 and 6), and every other outlet plus the ranking preview uses the midpoint. `src/farmbench/catalog/data/grain-handling.json` is the data contract (`lat.md/catalog-domains.md`), so an 8 that exceeds a published max is a wrong price, and the ranked-destination net (Stage 1) disagrees with the cash the same buyer pays.
- **Null-rate semantics (F-14-08, Low).** With `centsPerBuPerPoint` null/undefined, `elevatorDryingFeeCents` charges a flat `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` per bushel regardless of moisture points, while `settle_elevator` charges per point. Crops whose catalog fee is null therefore price differently by outlet.

## Fix

Add one resolver in `src/farmbench/engine/elevator.ts`, e.g. `elevatorDryingRateCentsPerPoint(profile)` returning the catalog midpoint or `null`, and use it in `logistics.ts`, `markets-tool-sell-spot.ts`, `community.ts` and `marketing-contracts.ts`. In `settle_elevator` pass that value instead of the literal `8`. For a null rate, decide once whether null means "no drying fee" (return 0) or "flat provisional" and encode it in the resolver, not in each caller.
