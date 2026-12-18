# Stage 5 - Sale execution

## What works (source-verified)

- `sell_product` (`src/farmbench/tools/registry/markets.ts`, ~lines 909-1136)
  routes to
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (~line 476), a real mutation: it consumes inventory lots, removes head for a
  matching cull product when a pickup is booked, posts the sale ledger, and
  books either cash or a processor receivable (`proceedsAccountId`, ~line
  1489). It can schedule a pickup (`schedulePickup` or `channel: processor`)
  through `processorPickupFromSale` (~lines 1436-1455).
- Every sale passes `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  before head removal, inventory or cash settlement, covering standstill,
  quarantine, withdrawal, clinical sickness, deadstock, certificate and
  traceability, with enabling tools per code.
- Partial sales apportion head and value deterministically
  (`removeHeadAndValue`), and processed-lot provenance prevents removing the
  same head twice.
- Dispatch validation accepts the broad sale vocabulary
  (`COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`,
  ~line 1199): product, species, unit, quantity, head, channel, pickupDay and
  schedulePickup are all expressible at the invoke boundary.

## Gaps for an agent

- **The provider-facing schema omits the required quantity.** The `sell_product`
  description never names `quantity`/`qty`, `pickupDay` or `schedulePickup`, and
  `src/farmbench/tools/registry.ts#mutationToolArgKeys` (~lines 391-413) keeps
  only described keys for generated mutation schemas. The committed provider
  schema (`docs/reference/tools/markets-7.json`, `sell_product`) has no
  `quantity`, `pickupDay` or `schedulePickup`; `send_to_processing` has no
  `headCount` (`markets-8.json`) although both handlers require them
  (SL-07, High).
- No processor slot capacity is read or booked on this path (SL-10, Medium),
  and the pickup channel pays no premium to offset the risk (SL-18, Medium).
- There is no pre-sale counterfactual quote for a pickup: the sale result only
  echoes the booked `scheduledId`/`pickupDay`/`dueDay` after the fact
  (~lines 1618-1627). The counterfactual harness for this lens is a herd-health
  proxy (SL-11).
- `weight`, `weightKg`, `lotId`, `inventoryLotId` and non-processor `channel`
  values are accepted but silently ignored by the handler (SL-05, Low).

## Verdict

**Exposed and settled at the engine boundary, not fully reachable through the
advertised schema**: the mutation is real and gated, but a schema-driven native
caller cannot express the quantity or the pickup timing.
