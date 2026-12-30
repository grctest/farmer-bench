# Executed — dispatch, handler mutation and Night settlement

Covers the **Executed** gate and the execution half of section-3 **stage 2** / **stage 3**.
Evidence class: `source-verified`; no runtime probe was performed.

## End-to-end call chain (`send_to_processing`)

1. `invokeTool` -> `invokeToolCore` in `src/farmbench/runner/dispatcher.ts` normalizes the name and
   arguments (`normalizeToolArgKeys`), checks phase/round budget, and calls
   `validateToolArgs` (`src/farmbench/runner/tool-validation.ts#validateToolArgs`): Ajv validates
   the closed schema, then the ignored-argument policy rejects unsupported keys.
2. `tool.invoke(state, args, context)` runs the handler in
   `src/farmbench/tools/registry/markets.ts` (`send_to_processing`). It resolves
   `processorId = catalog.markets.processors[0]?.id`, builds
   `processorStandingKey = processorReputationKey(processorId)` and reads
   `getBuyerStanding(state, processorStandingKey)`; `buyerStandingBlock` returns
   `BUYER_SUSPENDED` before any mutation when blacklisted.
3. The handler validates `headCount`, herd/species, optional `pickupDay`/`pickupYearIndex`, runs
   `livestockSaleGate`, `processorDeliveryAcceptance`, capacity (`processorCapacityForState`,
   `processorDeliverySlots`), transport (`processorTransportSettlement`), and pricing
   (`herdWelfare`, welfare premium, `processorStanding.priceMultiplier`,
   `applyLateSaleDiscountCents`, certification premium).
4. Mutations: `removeHeadAndValue` removes live head/value; `livestockSaleBookValueEntries` +
   `postLedgerEntry` books `receivables`; a `kind:'processing'` item is appended to
   `state.scheduled`; `extendedSystems.processorDeliveryUsage` and `processorSlotLedger` are
   updated (`withProcessorSlotBooking`); `recordWelfareReputation` adjusts `processor` standing.
5. Night: `src/farmbench/engine/market-system.ts` calls `settleDueProcessing(next, clock)` only
   when `clock.phase === 'night'`; `settleProcessingItems` collects `amountCents` from
   `receivables` into `cash` under key `PROCESSING-PAYMENT:<itemId>`, writes off any
   `missedPickupCents` under key `PROCESSING-MISSED-PICKUP:<itemId>:<missCount>`, removes the
   scheduled row, and updates the source herd's pickup history.
6. Pickup miss: `src/farmbench/engine/livestock.ts` (livestock Night advance) reschedules a due
   processing item by 3 days, reduces the receivable, emits `PROCESSOR_PICKUP_MISSED`, and applies
   `adjustReputation(next, COUNTERPARTY.processor, -Math.min(6, misses * 3), 'processor pickup missed')`.

## Evidence matrix

| Step | Public surface | Predicate / schema | Handler | Engine mutation | Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV | Anchor | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Dispatch | `send_to_processing` | `M/A/E`; `markets`; `LIVESTOCK_ONLY_TOOLS` | `marketsToolEntries` entry | none | — | — | schema exported | — | `tools/registry/markets.ts`; `tools/registry.ts#availableToolsForState` | source-verified |
| Validate args | same | closed fallback schema; `head`→`headCount`, `herd_id`→`herdId`, `pickup_day`→`pickupDay`, `pickup_year_index`→`pickupYearIndex` | — | none | — | — | rejection issues | — | `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#TOOL_ARG_ALIASES` | source-verified |
| Standing gate | same | reads persisted `getBuyerStanding` / `buyerStandingBlock` | `send_to_processing` | none before block | — | `reputation` unchanged | `BUYER_SUSPENDED` + `enablingTool` | none | `engine/buyer-standing.ts#buyerStandingBlock`; `engine/reputation.ts#processorReputationKey` | source-verified |
| Sale gates | same | `livestockSaleGate`, welfare floor, weight bounds, residue | `send_to_processing` | none on reject | — | herd unchanged | specific code + reason | none | `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/livestock-processing.ts#processorDeliveryAcceptance` | source-verified |
| Capacity | `get_processor_queue` / same | persisted slot ledger + state-derived capacity | `manageProcessorQueue`; `send_to_processing` | slot ledger increment only on accepted delivery | — | `extendedSystems.processorSlotLedger` validated by `assertNutrientAndProcessorSeams` | `NO_DELIVERY_SLOT`; `remainingToday` | none | `engine/livestock-processing.ts#processorCapacityForState`, `#withProcessorSlotBooking`, `#processorSlotLedgerKey` | source-verified |
| Delivery + pricing | same | positive integer head; farmer owns herd; welfare + standing multipliers | `send_to_processing` | `removeHeadAndValue`, `recordWelfareReputation` | Night settlement | `livestock`, `scheduled`, `reputation` | result includes `processorStanding*`, `payoutCents`, `pickupDay` | `receivables` debit vs `livestock` credit + margin/loss | `tools/registry/markets.ts`; `engine/livestock-value.ts#removeHeadAndValue` | source-verified |
| Night collection | — | due ordinal <= now | `settleProcessingItems` | cash + receivable; removes scheduled | `market-system.ts` night branch | scheduled row gone; memo dedupe key | `PROCESSOR_PICKUP_MISSED` on miss; notice otherwise | `cash` debit / `receivables` credit | `engine/market-system.ts#settleDueProcessing` | source-verified |
| Pickup miss | — | seeded weather/outage miss | livestock Night | adjusts `scheduled`, `notices`, `reputation` | `engine/livestock.ts` Night | bounded miss count; reschedule | notice | write-off | `engine/livestock.ts` (processing-miss block) | source-verified |
| Alternative outlet | `sell_product` (`channel: processor`) | `schedulePickup`; no `buyerStandingBlock`, no standing multipliers | `sellLivestockProduct` | `processorPickupFromSale` appends `kind:'processing'` | same `settleDueProcessing` | `scheduled`; reputation via unconditional `recordSaleReputation(..., 'processor')` | result data | `receivables` if pickup else cash | `tools/livestock/registry-livestock-sales.ts` | source-verified |
| Alternative branch | `manage_livestock action: processor_delivery` | branch exists; action **not** advertised in `MANAGE_LIVESTOCK_ACTIONS` | `manageLivestockDepth` | removes head, books receivable, slot ledger | same Night | no `recordWelfareReputation`; no standing price/terms | `amountCents` | `receivables` | `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified |

## Trace findings

- `send_to_processing` is a real synchronous mutation with a non-destructive rejection path and a
  Night settlement caller; the **Executed** gate passes for that path.
- The **same physical processor delivery** is reachable through two additional doors that do not
  enforce the standing gates: `sell_product` (`channel: processor` / `schedulePickup: true`) and the
  undocumented `manage_livestock action: processor_delivery`. PR-H1.
- `sell_product` calls `recordSaleReputation(state, 'processor', revenueCents)` for every
  livestock-product sale, including non-processor channels (spot honey/auction, etc.), so the
  processor key is credited by transactions that are not processor sales. PR-H1.

## Status

- **Executed: pass on `send_to_processing`; partial for the entity as a whole** because the two
  other processor outlets bypass the standing engine (PR-H1). No Critical issue was found in this
  gate.

