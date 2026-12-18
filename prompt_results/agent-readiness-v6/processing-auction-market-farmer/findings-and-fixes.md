# Findings and fixes — processing-and-auction-market farmer

All findings are **source-verified** from current `src/farmbench`. No runtime probe was run. Severity rubric: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

## Summary

| ID | Severity | Finding | Stage |
| --- | --- | --- | --- |
| PA-02 | Medium | Pickup-day capacity checked against today's usage and never reserved; the two processor handlers do not share future-day capacity | 2 |
| PA-03 | Medium | Unbounded `pickupDay` persists a scheduled item whose `dueDay` is outside 1..365 | 2, 6 |
| PA-04 | Medium | Processor receivable ids derive from `state.scheduled.length + 1` with no high-water mark | 2, 6 |
| PA-05 | Medium | Gate-posted evasion fine discarded on downstream rejection paths of auction/processor outlets | 2, 3, 4 |
| PA-06 | Medium | `manage_markets action=weight` reads `herdId` but the exported schema omits it | 5 |
| PA-07 | Low | Deadstock refusal points at `manage_livestock action:depopulate` instead of the disposal task | 4 |
| PA-08 | Low | `send_to_processing` omits the lot food-safety/residue checks the other live outlets apply | 4 |

Critical: 0. High: 0. Medium: 5. Low: 2.

---

## PA-02 [Medium] Pickup-day capacity is checked against today's usage and never reserved

**Evidence (source-verified).** `src/farmbench/tools/registry/markets.ts#send_to_processing` computes `usageKey = ${state.clock.yearIndex}-${state.clock.day}` (line 1583), reads `usedToday = processorCapacityForState(state).usedToday` (lines 1584-1585), passes `readyDay: requestedPickupDay` into `processorDeliverySlots` with `dailyCapacityHead: dailyCapacityHead - usedToday` (lines 1587-1599), and on success books `processorDeliveryUsage[usageKey] = usedToday + headCount` plus `withProcessorSlotBooking(state, slotProcessorId, state.clock.yearIndex, state.clock.day, headCount)` (lines 1940-1950). The ledger is keyed to the **booking day**, not `slot.slotDay`/`dueDay`. `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` `processor_delivery` branch has no `pickupDay` argument (lines 513-735); it books only `deliveredToday = slot.slotDay === state.clock.day ? headCount : 0` (lines 842-859). `processorDeliverySlots` (`livestock-processing.ts` line 807) only counts accepted slots *within one plan invocation*, so two separate calls for the same future day each see zero usage. `processorDeliveryAcceptance` also reads `bookedHead` at today's date (`markets.ts` lines 1743-1761; `depth.ts` lines 670-684).

**Impact.** A day's processor capacity can be silently exceeded across calls, and an agent comparing the two handlers cannot rely on `get_processor_queue` for a future pickup. Money is not minted, but a core advertised constraint (finite daily slots) is unenforced on future days.

**Exact fix.**
1. In `src/farmbench/engine/livestock-processing.ts`, add `processorReservationKey({processorId, yearIndex, day})` distinct from `processorSlotLedgerKey`, plus `processorBookedHeadForDay(state, processorId, yearIndex, day)` that reads the persisted future-day ledger.
2. In `markets.ts#send_to_processing`, replace today's `usedToday` in the `processorDeliverySlots` capacity argument and in `processorDeliveryAcceptance.bookedHead` with `processorBookedHeadForDay(..., requestedPickupDay's yearIndex/day-of-year)`, and book the successful load under that future-day key (use `item.dueYearIndex`/`item.dueDay`, normalized with the modulo rule from `processorPickupFromSale`).
3. In `registry-livestock-depth.ts#processor_delivery`, use the same reservation helper and day so both handlers contend on one ledger.
4. In `manageProcessorQueue`, project the next 7 days of reservations, not just today.

**Regression scenarios.**
- Positive: with daily capacity 100 on day 120, `send_to_processing` books 100 head for `pickupDay:120`; a subsequent `processor_delivery` for same-day pickup returns `NO_DELIVERY_SLOT` and head/cash are unchanged; `get_processor_queue` shows `remainingToday = 0` for day 120.
- Negative: `pickupDay:120` with head > 100 is rejected with `NO_DELIVERY_SLOT` including `dailyCapacityHead`, `usedToday` and the slot plan; no scheduled item or ledger post is created.

---

## PA-03 [Medium] Unbounded `pickupDay` persists `dueDay` outside 1..365

**Evidence (source-verified).** `markets.ts#send_to_processing` validates `requestedPickupDay` only as a safe integer `>= state.clock.day` (lines 1451-1468); there is no upper bound. It then writes `dueDay: dueDay > 365 ? dueDay - 365 : dueDay` and `dueYearIndex: dueDay > 365 ? state.clock.yearIndex + 1 : state.clock.yearIndex` (lines 1893/1897). Depth repeats the single-subtraction form (lines 832-834). By contrast `livestock-processing.ts#processorPickupFromSale` (line 512) normalizes with `((requested - 1) % 365) + 1` and `dueYearIndex + Math.floor((requested - 1)/365)`. `settleProcessingItems` uses absolute ordinals, so cash still clears, but `foundation.ts#nextProcessorPickup` (lines 331-357) feeds `item.dueDay` straight into `weatherForStateRead`, producing an out-of-range day lookup and a misleading `processorPickupRisk`. No invariant checks the processing-item `dueDay` range (`invariants-extra.ts#assertScheduledItems` lines 755-818 validates only grant/input kinds; `invariants.ts` line 1615 checks safe non-negative integer only).

**Impact.** An agent can book a pickup arbitrarily far beyond the season; observation of pickup risk diverges from settlement truth, and a persisted field breaks the 1..365 day-of-year convention relied on by reads.

**Exact fix.**
1. In `markets.ts#send_to_processing`, reject `requestedPickupDay > state.clock.day + 364` with `VALIDATION_ERROR` and `data: { pickupDay, allowedRange: [state.clock.day, state.clock.day + 364] }` (or clamp with an explicit `normalizedDue` echoed in the result).
2. Replace the hand-rolled normalization at lines 1893/1897 and `depth.ts` lines 832-834 with the modulo/`Math.floor` form from `processorPickupFromSale` (extract a shared `dueDateFromOrdinal(day, yearIndex)` helper in `livestock-processing.ts`).
3. Add a `dueDay` 1..365 range check for `kind:'processing'` in `invariants-extra.ts#assertScheduledItems`.

**Regression scenarios.**
- Positive: `pickupDay = state.clock.day + 40` is accepted, `dueDay ∈ [1,365]`, `dueYearIndex` advances correctly across the boundary, and `processorPickupRisk` resolves a real seeded forecast day.
- Negative: `pickupDay = state.clock.day + 800` is rejected with `VALIDATION_ERROR`; no scheduled item is appended and no head value removed.

---

## PA-04 [Medium] Processor receivable ids derive from array length

**Evidence (source-verified).** `markets.ts` line 1892 and `registry-livestock-depth.ts` line 831 build `PROC-${year}-${day}-${state.scheduled.length + 1}`; `registry-livestock-sales.ts` line 1446 passes `scheduledCount: state.scheduled.length` into `livestock-processing.ts#processorPickupFromSale`, which builds the same template at line 511. `market-system.ts#settleProcessingItems` (lines 1167-1170) removes due items with `scheduled.filter(entry => entry.id !== item.id)`, so a duplicate id drops both receivables; `invariants.ts#assertUnique` (lines 1398-1401) rejects duplicate scheduled ids on the next state check.

**Impact.** After a settlement removes an item, the same `year-day-index` can be regenerated on a later call, risking a dropped receivable or a harness invariant failure.

**Exact fix.** Add a persisted `scheduledIdHighWater` (integer) to `ExtendedSystemsState` and a helper `nextScheduledId(state, prefix)` in `src/farmbench/engine/state/record-state.ts` that increments it; replace all three `PROC-` builders with that helper. Add an invariant that every `scheduled[].id` sequence suffix is `<= scheduledIdHighWater`.

**Regression scenarios.**
- Positive: create a processor item, settle it, create a second item on the same day; ids strictly increase and both receivables pay once.
- Negative: two creations in one phase never share an id, and `assertStateInvariants` passes after both.

---

## PA-05 [Medium] Gate-posted evasion fine lost on downstream rejection

**Evidence (source-verified).** `livestock-sale-gate.ts#livestockSaleGate` posts a once-keyed 25,000-cent evasion fine and returns `state: fine.state` on an otherwise allowed sale (lines 740-746; `postEvasionFine` line 339). Gate-blocked branches of every outlet correctly return `gate.state` (e.g. `depth.ts` line 291, `markets.ts` lines 1539-1564). Downstream rejection branches return the original `state` instead: `depth.ts` line 433 (`AUCTION_UNSOLD`), lines 605/685/737/760 (`processor_delivery` welfare/acceptance/capacity/transport), `markets.ts` lines 1602/1764/1785/1813/1846 (`send_to_processing`). The fine's ledger entry and observation marker are therefore absent after those rejections.

**Impact.** A compliance consequence is silently voided precisely when a sale fails; the agent sees no fine and the ledger is lighter than the persisted evasion. This is a materially misleading compliance gap for the narrow persona.

**Exact fix.** In each downstream rejection branch, return `gate.state` (and include `evasionFineCents: gate.evasionFineCents, evasionFinePosted: gate.evasionFinePosted` in `data`). Alternatively, hoist `postEvasionFine` out of `livestockSaleGate` into an explicit outlet-owned call made before any downstream gate, and have every branch thread its returned state.

**Regression scenarios.**
- Positive: a herd carrying a valid unreported-HPAI evasion marker attempted at an unsold ring posts the 25,000-cent fine exactly once (ledger once-key present) and reports `evasionFineCents` in `AUCTION_UNSOLD`.
- Negative: an ordinary unsold auction on a clean herd posts no fine and leaves `state` byte-identical apart from the result.

---

## PA-06 [Medium] `manage_markets action=weight` `herdId` absent from exported schema

**Evidence (source-verified).** `src/farmbench/tools/registry/market-rhythm.ts` lines 176-233 read `herdId`/`herd_id` and use `herd.avgWeightKg`; `lat.md/events-markets.md#Market report rhythm` documents this path. But `src/farmbench/tools/input-schema-fallbacks.json` `tools.manage_markets = ['action','crop','cropId','crop_id','weightKg','species']` — no `herdId`/`herd_id` — and `registry.ts#fallbackInputSchema` builds the provider-closed `inputSchema` from those keys; `exportToolSchemas` publishes that schema. Dispatch validation uses the domain-wide migration schema, so the call works if hand-written, but a provider-driven agent cannot discover the argument.

**Impact.** Material agent friction and a hidden persisted-truth path: the advertised "persisted herd weight" advice is unreachable through the documented public schema.

**Exact fix.** Add `herdId` and `herd_id` to `TOOL_ARG_KEYS_BY_NAME['manage_markets']` in `src/farmbench/tools/input-schema-fallbacks.ts` (and regenerate `input-schema-fallbacks.json`), or declare an explicit `inputSchema` on the `marketRhythmToolEntries` `manage_markets` tool listing both spellings. Confirm `mutationToolArgKeys` keeps them (the description already contains "herd").

**Regression scenarios.**
- Positive: `exportToolSchemas()` entry for `manage_markets` contains `herd_id`; calling `action:'weight', herd_id:'<id>'` returns `weightSource:'herd-state'` with the herd's weight.
- Negative: calling `action:'weight'` without an id still returns legacy advice from `species`/`weightKg`, and a caller-supplied weight is ignored when `herd_id` is present.

---

## PA-07 [Low] Deadstock refusal names the wrong enabling tool

**Evidence (source-verified).** `livestock-sale-gate.ts#livestockSaleEnablingTool` line 134 maps `DEADSTOCK_NOT_SALEABLE` to `manage_livestock action:depopulate`. Depopulation is a reportable-disease herd action (`registry-livestock-followups.ts#depopulateFollowup` line 552); the actual deadstock disposal cure is `husbandry_task` with `task: 'dispose'` (`animal-care.ts` line 364 tool name, line 677 handler, line 773 comment).

**Impact.** A rejected sale names a tool that cannot clear the deadstock gate — localized guidance drift.

**Exact fix.** Change line 134 to return `husbandry_task task:dispose` (registered tool name), matching the `enablingToolCoverageReport` convention. Keep `depopulate` guidance only for `CONTROL_ZONE_BLOCK`.

**Regression scenarios.**
- Positive: `DEADSTOCK_NOT_SALEABLE` result's `enablingTool` resolves to the registered `husbandry_task` tool and a later `husbandry_task task:dispose` clears the gate.
- Negative: a live-herd depopulation still reports `manage_livestock action:depopulate` as its own enabling tool, so the two cures are not confused.

---

## PA-08 [Low] `send_to_processing` omits lot food-safety / residue checks

**Evidence (source-verified).** `livestockSaleGate` itself does not check collected-product lots. `registry-livestock.ts#liveHeadSaleGateBlock` (lines 2693-2716) adds `lotFoodSafetyBlock` and `honeyTradeBlocked`; `registry-livestock-depth.ts#manageLivestockDepth` `auction` (lines 320-334) and `processor_delivery` (lines 562-598, including `livestockResidueTest`) add them too. `markets.ts#send_to_processing` calls only `livestockSaleGate` (line 1533) — there is no `lotFoodSafetyBlock`/`livestockResidueTest` call anywhere in that file (its only residue references are in the unrelated `sell_product` path, lines 1048-1078).

**Impact.** A held or untraceable cull-product lot blocks every other live/processor outlet but not this one — a helper-parity gap. Whether it is an intended scope difference is not provable from source; reported as a parity risk, not runtime-confirmed.

**Exact fix.** In `markets.ts#send_to_processing`, immediately after the gate check, call `lotFoodSafetyBlock(state.inventory.filter(lot => lot.productId === CULL_PRODUCT_BY_SPECIES[species]))` and `livestockResidueTest(...)` as `processor_delivery` does, returning their codes with an `enablingTool` before any head removal or receivable booking.

**Regression scenarios.**
- Positive: with a held cull-product lot, `send_to_processing` returns the same `UNSOUND_LOT`/lot-hold code and enabling tool as `processor_delivery`, with no head or cash change.
- Negative: with clean lots, the delivery proceeds identically to today's result.

---

## Resolved since prior audit (do not re-report as open)

- **PA-01 (prior) — herd/gate checks in `send_to_processing`.** Refuted. Current `markets.ts#send_to_processing` resolves `herdId` and returns `UNKNOWN_HERD` (lines 1470-1487), rejects a species mismatch with `VALIDATION_ERROR` (1489-1499), and rejects insufficient head with `INSUFFICIENT_INVENTORY` (1501-1512). **source-verified**.
- **Prior suspicion: only one processor handler calls the capacity helpers.** Refuted. Both `markets.ts#send_to_processing` (lines 1584/1587) and `registry-livestock-depth.ts#processor_delivery` (lines 664/720) call `processorCapacityForState` and `processorDeliverySlots`; PA-02 concerns *future-day reservation*, not a missing call. **source-verified**.
- **Prior suspicion: `settleDueProcessing` has no Night caller.** Refuted. `market-system.ts` line 549-551 calls it when `clock.phase === 'night'`, with the definition at line 1124. **source-verified**.
