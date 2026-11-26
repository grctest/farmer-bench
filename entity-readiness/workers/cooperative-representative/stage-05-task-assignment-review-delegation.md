# Stage 5 — Task assignment, review and delegation

**Verdict: Partially functional.** Handler validation and rollback-on-rejection are real for lot/bushel/membership checks, but there is no `coop_contract` contract validation, no standing-derived term check, and no `ORG_OWNER_ID` gate on co-op delivery.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Gate / result |
|---|---|---|---|
| `coop_contract` delivery validates counterparty, commodity, quantity and standing | source-verified (false) | `deliver_to_coop` (`tools/registry/community.ts:161-204`) validates lot id, `unit === 'bu'`, `bushels <= lot.quantity`, membership; it never reads a channel, contract, counterparty key or standing | Executed / fail (OB-CR-03, OB-CR-05) |
| `ORG_OWNER_ID` governs who may commit the farm | source-verified (absence on this path) | `ORG_OWNER_ID` is enforced on delegation/work-order paths (`engine/delegation.ts`, `tools/registry/delegation.ts`); no invocation in `deliver_to_coop`, `join_coop`, or the call tools | Effective / partial |
| Rejected delivery rolls back without moving inventory or minting premium | source-verified | `deliver_to_coop` returns before `sellSpotLot` on unknown lot (`:171`), wrong unit (`:174`), bad bushels (`:186`), missing coop (`:198`), no price (`:209`); `sellSpotLot` validates before posting (`engine/markets.ts:674-759`) | Executed / pass |
| Alias keys normalize | source-verified | `TOOL_ARG_ALIASES.lot_id -> lotId` (`tools/registry-types.ts:217`), `normalizeToolArgKeys` applied at invoke boundary (`runner/dispatcher.ts:64`, `tool-validation.ts`); handler also accepts aliases via `stringArgAny` | Reachable / pass |
| No caller-supplied premium overrides contract truth | source-verified | `deliver_to_coop` reads `marketPrice` from state and rejects caller pricing by omission; `sellSpotLot` caps at 2× authoritative quote (`markets.ts:697-705`) | Effective / pass |
| Co-op delivery does not clear a scheduled delivery obligation | source-verified | `deliver_to_coop` does not touch `state.scheduled`; `scheduleHaulBooking` canonicalizes `coop_contract` to `elevator` (`logistics.ts:114,442,463`) | Effective / fail (OB-CR-03) |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `deliver_to_coop` (phase `M/A/E`, args `lotId`/`lot_id`, `bushels`/`quantity`); fallback key coverage via `COMMON_TOOL_ARG_KEYS` (OB-CR-11). `sign_marketing_contract` (`buyer: 'coop_contract'`, `qty`, `deliveryDay`, `deliverySlot`, `type`, `maxMoisturePct`); `schedule_delivery`/`haul_load` via `tools/registry/logistics.ts` (`scheduleHaulBooking`, dest may be `coop_contract`), `assign_task`/`verify_task` via `tools/registry/delegation.ts`.
2. **Registration/availability predicate.** `communityToolEntries` (`community.ts:95`), `marketsToolEntries`, `logisticsToolEntries`; assembled in `TOOL_REGISTRY` (`registry.ts:380`) with duplicate check `:434`; phase `M/A/E`; `availableToolsForState` `:498`.
3. **Handler.** `deliver_to_coop` resolves lot → validates → `marketPrice` → `sellSpotLot` → patronage postings → standing delta. `scheduleHaulBooking` (`logistics.ts:418-479`) books `kind:'delivery'` with `productId = canonicalDeliveryDest(dest)` and creates a `haul` work order via `createOperationWorkOrder`.
4. **Engine mutation.** `sellSpotLot` consumes inventory and posts sale (`markets.ts:719-759`); `deliver_to_coop` posts two patronage entries and updates co-op state (`community.ts:230-303`). `scheduleHaulBooking` appends a scheduled item and work order; `haul_load` consumes matching bookings (`logistics.ts:717-741`).
5. **Scheduler/Night caller.** `applyDeliveryWindowMisses` (`market-system.ts:645-757`) penalizes stale `kind:'delivery'` items using `item.productId` as buyer; because the canonical dest is `elevator`, a co-op booking debits elevator standing/notice, not `coop_contract`.
6. **Persisted state + invariants.** `inventory[]`, `ledger`, `coop`, `marketSalePaths.counterpartyStanding`, `scheduled[]`, `workOrders[]`. `assertUniqueIds`, `assertNonNegative`, `assertLedgerBalanced`, `assertScheduledItems` in `state/invariants.ts`; no invariant couples a co-op delivery to a contract or booking.
7. **Observation/alert.** `DELIVERY_WINDOW_MISSED` notice (`market-system.ts:679-686`) names canonical dest; `coop` observation block (`observe.ts:1789`); `get_market_standing` (`market-channels.ts:250`).
8. **Ledger/NAV settlement.** Sale → `cash`/`crop_sales` (`markets.ts:721-759`); patronage → `cash`/`coop_patronage` and `coop_equity`/`coop_patronage` (`community.ts:232-268`); NAV includes haircut co-op equity (`scoring.ts:150`).
9. **Exact source symbols.** `tools/registry/community.ts#deliver_to_coop`, `tools/registry/finance.ts#join_coop`, `tools/registry/logistics.ts#scheduleHaulBooking`, `#canonicalDeliveryDest`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`, `engine/markets.ts#sellSpotLot`, `engine/market-system.ts#applyDeliveryWindowMisses`, `engine/delegation.ts#ORG_OWNER_ID` (if exported; delegated ownership checks live in the delegation registry).
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

The immediate delivery path fails safely on malformed input and cannot be price-forged, but it is not a contract settlement: no counterparty, standing or obligation is validated, and no owner-authorization check is applied. Scheduled co-op haul bookings are merged into the elevator key, so a default is attributed to the wrong buyer.
