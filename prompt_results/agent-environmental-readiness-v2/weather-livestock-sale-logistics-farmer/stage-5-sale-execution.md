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
- **`channel` only selects the processor path indirectly.** `schedulePickup = schedulePickup === true || channel === 'processor'` for every product (`registry-livestock-sales.ts:468-470`), and `saleChannel` becomes `'processor'` whenever `schedulePickup` (`:523-528`); for non-honey products the other channel names are not interpreted, so `channel: 'spot'` does not suppress a pickup booked with `schedulePickup: true`. The original L3 claim that `channel: 'processor'` books no pickup is no longer true and has been invalidated.
- **`pickupDay` validation is shallow.** It accepts `0` (defaults to `day + 14`) or any day `>= state.clock.day`; `processorPickupFromSale` (`livestock-processing.ts:501-514`) normalizes a day beyond 365 into the next year, so there is no "past" acceptance. The real gaps are the missing upper bound (slots can be squatted) and the absence of any processor-capacity check when the sale books the pickup: `processorCapacityGate` is used only by the queue/delivery tools (`registry-livestock-depth.ts:105`), not by `sellLivestockProduct`.

## Key references

- `lat.md/marketing-channels.md#Unit-aware crop sale routing`, `lat.md/events-markets.md#Contracts and futures`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#procedureAdjustedSaleCents`
- `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`
- `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/registry/markets.ts`
