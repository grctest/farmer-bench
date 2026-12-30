# 5. Sale execution

## Scope

`sellLivestockProduct` (via `sell_product`), real inventory mutation and revenue
settlement.

## Mechanism (source-verified)

- **Handler.** `sellLivestockProduct`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
  line 481) resolves the catalog product, rejects caller-supplied prices
  (`PRODUCT_PRICE_ARGS`), runs the lot food-safety and settlement guards, validates
  `qty`/`quantity` against inventory, derives the unit price and grade multipliers
  from state, and optionally books a processor pickup when
  `channel === 'processor'` or `schedulePickup === true` (lines 563–636, 1566–1587).
- **Mutation and posting.** Inventory lots are decremented (lines 1408–1445). The
  ledger uses `livestockSaleBookValueEntries` with `proceedsAccountId` = `'cash'`
  for a spot sale or `'receivables'` for a processor pickup (lines 1616–1645). A
  processor pickup adds a `kind: 'processing'` scheduled item via
  `processorPickupFromSale` (`src/farmbench/engine/livestock-processing.ts`, lines
  529–561). Live head is removed only when the product is the species' matching cull
  product (lines 1518–1550).
- **Second outlet.** `send_to_processing`
  (`src/farmbench/tools/registry/markets.ts`, line 1880) removes live head, books the
  full claim as a receivable, and schedules a `processing` item; settlement is shared
  with the product path (`src/farmbench/engine/market-system.ts`,
  `settleProcessingItems`, lines 1162–1255).
- **Native argument surface.** `channel`, `species`, `head`, `headCount`, `herdId`,
  `weight`, `quantity`/`qty`, `product`/`productId` are in
  `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`
  (~lines 1390–1475), and the pickup fields `schedulePickup`, `pickupDay`,
  `pickupYearIndex` are declared in `PROCESSOR_PICKUP_HANDLER_ARG_KEYS` (lines
  304–322). All are expressible by a native tool caller. `weight`/`weightKg` are
  accepted but echoed in `ignoredCallerArgs` because weight comes from persisted
  herd state.

## Runtime probes

- `sell_product` on `seed1` for a traceable `eggs` lot (240 eggs):
  `{ product: 'eggs', qty: 120, channel: 'processor', pickupDay: 30 }` →
  `code: OK`, inventory 240 → 120, cash unchanged (receivable), scheduled item
  `PROC-0-1-1` with `amountCents: 3309`. A subsequent spot sale of 12 eggs returned
  `OK` and credited cash (331c).
- `send_to_processing` on `seed1` (layer, 5 head, pickup day 102) → `OK`, head
  60 → 55, receivable 752c, scheduled `PROC-0-101-1`, then the missed-pickup path
  rescheduled and discounted it (see [02-pickup-outcome.md](02-pickup-outcome.md)).
- `sell_product` with an untraceable lot returns `TRACEABILITY_INCOMPLETE` with an
  enabling tool, and caller price keys are rejected — the gate is real.

## What is broken or missing for an agent

1. **Product pickup rows mislabel quantity as `head` (Low, F-06).** For an eggs
   sale the scheduled item is `{ productId: 'layer', quantity: 120, unit: 'head' }`
   even though 120 is eggs, not head. `processorPickupFromSale` receives
   `head: headRemoved > 0 ? headRemoved : quantity` from
   `registry-livestock-sales.ts` (lines 1568–1575). The quantity and unit should come
   from the sold product (e.g. `products.products[productId].base_price.unit`) or
   the item should carry both `headAlreadyRemoved` and the product quantity.
2. **`weight` is accepted but has no effect (informational).** An agent that passes
   `weight` or `weightKg` gets it back in `ignoredCallerArgs`; there is no weight
   argument for `sell_product`. This is consistent with the state-derived pricing
   design, but should be called out in the tool description so a buyer does not
   expect it to set the settlement weight.
3. **No reschedule/cancel after booking (Medium, F-03).** See
   [03-delays.md](03-delays.md).

## Verdict

- Outcome: **pass** — real inventory/head mutation, catalog-derived pricing, ledger
  posting and delayed cash settlement all run through the public tool surface. One
  minor observability defect in the scheduled-unit label.
- Evidence: `source-verified` + `runtime-probed`.
