# Stage 5 - Export

Does `haulManure` mint an already-settled lot that bulk sale retires without a second credit?

## Public surface

- `manage_manure action=haul|sell` -> `src/farmbench/engine/manure-storage.ts#haulManure`.
- `sell_bulk_lot` -> `src/farmbench/tools/registry/manure.ts` (`sellBulkManureLot`).
- Catalog price: `src/farmbench/catalog/data/products/livestock.json` (`manure`, 2 cents/kg).

## What the design docs promise

`lat.md/environmental-systems.md#Manure storage and valorization`: `haulManure` prices export
with the existing freight helper and mints an already-settled, zero-book-value lot, which the
bulk-sale tool retires without a second cash credit; hauls are capped at 24 per crop year.

## Source trace

- `haulManure` validates the facility, integer kg <= stored level, distance, price, and the
  per-year haul cap (`haulsForYear`). It computes `loads = ceil(kg / MANURE_KG_PER_LOAD)` from
  the truck payload, charges `freightCostCents(distanceKm, loads)` to `storage` and credits
  `other_income` for `kg * priceCentsPerKg` in one balanced `pay` posting, with cash netted.
- It removes `min(kg, herdKg)` from the herd pool and `kg` from the named facility, records a
  `ManureHaulRecord` (`saleSettled: sell`), and when selling mints an inventory lot
  `{productId: 'manure', quantity: kg, valueCents: 0, saleSettled: true}`.
- `sell_bulk_lot` sees `saleSettled === true`: it zeroes the lot (quantity/value) and returns
  `OK` with `revenueCents: 0, saleSettled: true`, or `ALREADY_SETTLED` on a repeat.

## What works

- Revenue is paid once, at haul time, through a balanced ledger entry; the lot carries zero book value so NAV is not inflated.
- Bulk sale retires the lot with no second credit and a repeat is refused with a registered code.
- The 24-haul annual cap is per crop year, so retained records from an earlier year do not consume next season's allowance (resolved).
- Freight is charged separately and net proceeds are published.

## What is broken or missing for an AI agent

1. **No owner hours or labour for hauling (Low).** The haul is a pure cash+mass action; loading and hauling charge no hours, unlike compost pile/turn.
2. **Sale price makes export a loss by construction (Low).** Catalog manure is 2 cents/kg while the stored nutrient value used by application is much higher; hauling at the truckload freight rate usually nets negative (`netProceedsCents` is published, so it is visible, not hidden).
3. **The settled lot must be retired manually (Low).** Nothing prunes it if the agent forgets `sell_bulk_lot`; it sits at zero value in inventory (harmless, but it counts against lot caps and id lists).

## How to fix

- Charge haul/loading owner hours like the compost actions.
- Surface a per-kg nutrient-equivalent comparison beside the sale price so the agent can see the trade.
- Auto-retire a `saleSettled` lot at the next Night, or document the manual step in the haul response.
