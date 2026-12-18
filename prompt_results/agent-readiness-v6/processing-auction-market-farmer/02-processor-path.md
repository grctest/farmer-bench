# Stage 2 — Processor path (`send_to_processing` vs. `manage_livestock action=processor_delivery`)

**Stage verdict: functionally live, with two Medium defects (PA-02 future-day capacity, PA-03 unbounded `pickupDay`) and one Medium consequence-loss defect shared with auction (PA-05).** Both handlers are real, both call `processorCapacityForState`/`processorDeliverySlots`, both price from persisted state and both book a `kind:'processing'` receivable. They are **not** economically interchangeable on future pickup days. All claims are **source-verified**; no runtime probe.

## Evidence matrix

| Required capability | `send_to_processing` | `manage_livestock action=processor_delivery` | Evidence class |
| --- | --- | --- | --- |
| Registry | `markets.ts#marketsToolEntries` line 1418, order 66, phase `M/A/E`, domain `markets`, action `process` | `livestock.ts#livestockToolEntries` → `registry-livestock-depth.ts#manageLivestockDepth` line 512; `MANAGE_LIVESTOCK_ACTIONS` advertises the action | source-verified |
| Provider schema | fallback keys include `head`, `headCount`, `herd_id`, `species`, `pickupDay`, `pickup_day`, `transport`, `weightKg` (`input-schema-fallbacks.json tools.send_to_processing`) | `manage_livestock` fallback includes `head`, `headCount`, `herd_id`, `action` | source-verified |
| Availability | `LIVESTOCK_ONLY_TOOLS` gate in `registry.ts#availableToolsForState` line 1050 | `manage_livestock` available once `hasDomain(state,'livestock')` | source-verified |
| Integer head scope | `numberArg(input,'headCount',0)` + `Number.isSafeInteger` + `>0` (line 1443) | `headCount`/`head` + `Number.isSafeInteger` + `>0` (lines 513-519); `headCount > herd.head` → `INSUFFICIENT_INVENTORY` | source-verified |
| Herd resolution | `herdId` → `UNKNOWN_HERD`, species mismatch → `VALIDATION_ERROR`, head shortfall → `INSUFFICIENT_INVENTORY` (lines 1470-1512) | scoped by the `manageLivestock` herd lookup | source-verified |
| Sale gate | `livestockSaleGate` (line 1533) | `livestockSaleGate` (line 528) | source-verified |
| Capacity | `processorCapacityForState` + `processorDeliverySlots` with `readyDay = requestedPickupDay` (lines 1583-1599) | `processorCapacityForState` + `processorDeliverySlots` with `readyDay = state.clock.day` (lines 664-735) | source-verified |
| Welfare/weight acceptance | `processorDeliveryAcceptance` with slot-ledger fields (lines 1750-1762) | `processorDeliveryAcceptance` (lines 676-684) + explicit welfare floor (lines 599-617) | source-verified |
| Transport | `processorTransportSettlement` (lines 1806-1825) | `processorTransportSettlement` (lines 750-781) | source-verified |
| Species-specific pricing | layers `spent-hens` per head; feedlot/swine/broiler/sheep weight-graded; beef/dairy state-derived cull quote (lines 1686-1724) | `auctionBookValueCentsPerHead × gradeMultiplier(deliveryGrade)` (lines 782-785) | source-verified |
| Caller price rejection | `grade`, `avgWeightKg`, `weightKg`, capacity keys echoed in `ignoredArgs` (lines 1726-1736) | `grade`, `avgWeightKg`, weight/capacity bounds echoed (lines 657-663) | source-verified |
| Receivable booking | `livestockSaleBookValueEntries(..., proceedsAccountId:'receivables')` + scheduled `kind:'processing'` item (lines 1890-1913) | same pattern (lines 817-841) | source-verified |
| Pickup settlement | Night `settleDueProcessing` (`market-system.ts` lines 549-550, 1124-1173) | same | source-verified |

## Complete trace

**Exposed.** One registry entry per tool. `send_to_processing` is a `markets` tool at order 66, `phase: 'M/A/E'`; `processor_delivery` is one of the 31 advertised `manage_livestock` actions (`registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`, line 3607 area) dispatched by `manageLivestockDepth`. Both are provider-visible and admitted. No shadow registration exists: `TOOL_BY_NAME` throws on duplicates (`registry.ts` line 912).

**Reachable.** Both require the livestock domain. `send_to_processing` additionally honours buyer standing via `buyerStandingBlock` before any work (line 1429). `feedlot` animals must pass `cullClassForHerd(herd).cullClass !== 'not_ready'` (lines 1566-1582). A carcass delivery on an unweighed swine/feedlot/broiler herd is refused with `VALIDATION_ERROR` and `enablingTool: 'manage_herd_work action:run_weigh_session'` (lines 1630-1648) — hidden state is disclosed with a next tool.

**Executed.** Both handlers call the real engine:
- `livestock-processing.ts#processorCapacityForState` (line 144) reads `processorDeliveryUsage` keyed by `${yearIndex}-${day}` and `processorDailyCapacity` (line 73) = `max(largestHerdHead, min(500, ceil(0.6×totalHerdHead)))`.
- `#processorDeliverySlots` (line 807) assigns slots by ready day, welfare and priority; over-horizon head is reported as `deferredHead`/`overflow`, never silently accepted.
- `#processorDeliveryAcceptance` (line 966) refuses clinical sickness, quarantine, withdrawal, welfare below `WELFARE_MINIMUM_STANDARD`, overweight/underweight, past slots and over-booked capacity, before any head is removed.
- `#processorTransportSettlement` (line 1120) applies `transportWelfare` once and rejects below-floor journeys.
- `#removeHeadAndValue` + `livestockSaleBookValueEntries` post an inventory/value transfer and a balanced ledger entry; a `kind:'processing'` scheduled item is appended.

No caller-supplied capacity or price reaches settlement: both echo ignored keys.

**Effective.** The payout is species-specific and state-derived: spent-hens per head for layers; graded carcass at 62% dressing for feedlot; pork 74% for swine; broiler 72%; lamb cull value; beef/dairy at `cullQuoteForHerd`. Welfare multiplier, transport payout multiplier, buyer standing multiplier and the bounded 5% late-sale haircut (`applyLateSaleDiscountCents`, line 446) are applied once. The two handlers do **not** share economics — `processor_delivery` uses auction book value × grade, `send_to_processing` uses per-species processor rates — so an agent genuinely must compare them.

**Observable and recoverable.** `get_processor_queue` publishes the same capacity/queue; refusals are specific: `NO_DELIVERY_SLOT` returns `dailyCapacityHead`, `usedToday` and the full slot plan; `DELIVERY_REJECTED` returns the `reasons` array; feedlot immaturity names `manage_livestock action:feed`. PA-05: when the shared gate itself posts an evasion fine, downstream rejection branches in both handlers return the pre-gate `state`, dropping that fine.

**Settled and durable.** Both book the receivable against the `receivables` account and debit `cash` at Night via `settleProcessingItems`, which credits `receivables` and debits `cash` exactly once per due item, then removes it from `state.scheduled` (`market-system.ts` lines 1136-1173). `processorSlotLedger`/`processorDeliveryUsage` persist bookings on `extendedSystems`. `assertStateInvariants` enforces scheduled-id uniqueness (`invariants.ts` lines 1398-1401) and non-negative safe integers for `scheduled.*.dueDay` (lines 1614-1624).

**Repeatable and economical.** A second delivery works: after a settlement removes an item, capacity usage for its day remains recorded, so a new booking re-computes from the persisted ledger. Guard paths fail safely (validation, insufficient inventory, capacity, gates) without mutating head or cash — except the evasion-fine loss (PA-05).

## Defects localized here

- **PA-02 (Medium):** `send_to_processing` checks requested-day capacity using **today's** `usedToday` (line 1585) and books usage under **today's** `usageKey` (line 1583; persisted at 1940-1950). `processor_delivery` has no `pickupDay` parameter at all. Future pickup days are therefore never reserved, and the two handlers cannot contend on the same future day.
- **PA-03 (Medium):** `pickupDay` is validated only against the lower bound (lines 1451-1468). The scheduled item normalizes `dueDay` by subtracting 365 once (lines 1893/1897; depth equivalent at 832-834), so a large value persists `dueDay > 365`, outside the 1..365 convention and the day used by `foundation.ts#nextProcessorPickup` weather reads.
- **PA-04 (Medium):** the scheduled id `PROC-${year}-${day}-${state.scheduled.length + 1}` (markets line 1892, depth line 831) has no high-water mark; `settleProcessingItems` removes by id with `filter`, so an id collision drops a receivable or trips `assertUnique`.
- **PA-05 (Medium):** gate-posted evasion fine dropped on downstream rejections (see `04-sale-gates.md`).
