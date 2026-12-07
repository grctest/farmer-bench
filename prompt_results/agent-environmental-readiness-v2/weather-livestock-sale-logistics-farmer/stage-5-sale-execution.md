# Stage 5 — Sale execution

Is `sellLivestockProduct` genuinely exposed, reachable and functional for a native tool caller?

## What works

- **It is reachable from the public surface.** `sellLivestockProduct` is exported from `src/farmbench/tools/livestock/registry-livestock.ts` and invoked by the market-channels tool (`src/farmbench/tools/registry/market-channels.ts`) and the markets tool (`src/farmbench/tools/registry/markets.ts`), not by a private path.
- **It performs real state mutation.** It validates the catalog product, filters real inventory lots, checks food-safety and residue gates, computes a quantity from inventory, mutates `inventory`, removes head from the herd on a processing sale (`removeHeadAndValue`, appending a `sale` movement), posts a balanced ledger entry, and either credits `cash` (spot) or books a `receivables` debit plus a scheduled pickup (`processor` channel) (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`).
- **Caller cannot mint price.** Product price args are rejected (`PRODUCT_PRICE_ARGS` → `INVALID_SALE`), and quality/standing inputs are ignored in favour of persisted state.
- **The gate is authoritative.** The sale runs through `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) for standstill, quarantine, withdrawal, certificate and maturity, and the procedure multiplier prices sales consistently (`procedureAdjustedSaleCents`).
- **Processor channel books a real receivable.** `processorPickupFromSale` creates a `kind: 'processing'` item with `amountCents`, `quantity`, `unit: 'head'` and provenance; it settles later via stage 3.

## What is broken or missing for an AI agent

- **Head is removed at sale, before pickup.** On a processor sale the animal leaves the herd immediately while payment is deferred to the pickup. If the pickup is repeatedly missed, the agent has neither the animal nor the cash. This is intentional (the receivable is recognized at send) but is a cash-flow trap the agent must understand, and no tool warns about it.
- **`channel` is only meaningful for honey.** For non-honey products `saleChannel` collapses to `'processor'` when `schedulePickup` is set and `''` otherwise; the `channel` argument is not used to select processor vs spot for meat. An agent passing `channel: 'processor'` for a meat product without `schedulePickup` gets no pickup booked. (Low.)
- **`pickupDay` validation is shallow.** It accepts `0` or any day `>= state.clock.day`, including a day in the past relative to the pickup's own year rollover logic; the reschedule math (`+3`) can push an item past 365 and it rolls into the next year correctly, but there is no cap on how far out an agent can book, so slots can be squatted.

## Key references

- `lat.md/marketing-channels.md#Unit-aware crop sale routing`, `lat.md/events-markets.md#Contracts and futures`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#procedureAdjustedSaleCents`
- `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`
- `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets.ts`
