# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

`assertStateInvariants` validates the machine seam (lead-time/date fields,
auction listing bounds and unique ids, advice-read bounds/unique ids/valid
dates) and is called on the Night hub; `runTick` always runs
`assertSummaryInvariants`. The late-order, insufficient-cash, duplicate,
D-rated-credit and wrong-phase paths all fail safely without posting or
delivering. No fixed-seed 365-day run was executed, so terminal-state durability
is not runtime-proven; the source-level invariants and state paths are present.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Invariant hub | `assertStateInvariants(state)` | Called in `runTick` on Night (and summary tier every tick) | Validates machine seam (`leadTimeDays` non-negative integer, optional ordered/available dates), `assertAuctionSeams` (bounded unique listings), `assertAdviceState` (bounded/unique reads, finite values, valid dates), term loans (non-negative integer balances/rates, valid dates) | n/a | Throws TypeError/RangeError on breach | n/a | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-foundation.ts#assertMachineSeams`, `#assertAuctionSeams`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` | source-verified |
| Late-order guard | `buy_machine` | Phase `M/A/E` | `LEAD_TIME_EXCEEDS_HORIZON` before any post | No mutation | Code + `availableDay` | No cash/loan | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Insufficient cash guard | `buy_machine` / `repair_machine` | Same | `INSUFFICIENT_CASH` / `INSUFFICIENT_FUNDS` before the post; a financed purchase checks `fundedState.finance.cashCents` but returns the original state on refusal | No mutation | Code + `enablingTool: 'borrow_operating_line'` | No posting | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Duplicate guard | `buy_machine`, `repair_machine`, `settle_machine_auction` | Same | `DUPLICATE_EQUIPMENT` / `DUPLICATE_MACHINE` / `DUPLICATE_FINANCING`; repair `ALREADY_SETTLED`/`REPAIR_ALREADY_PENDING`; auction `NEEDS_RELIST`/`AUCTION_CLOSED` | Refusals return unchanged state | Specific codes | No second post | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Wrong-phase guard | Dispatcher phase gate for the dealer tools | `buy_machine`/`cancel_machine_order`/`sell_machine`/`repair_machine`/auction tools `M/A/E`; `get_advice`/`get_machinery_status` `*` | `invokeTool` rejects a tool not available in the current phase before handler | No mutation | Phase refusal | No post | `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/tools/registry.ts#availableToolsForState`, `#toolsForPhase` | source-verified |
| Delivery durability | `runTick` | Canonical 16-system order, machinery Night pass | `applyDeliveryNotices` emits once; `machineDelivered` is the binding predicate | Machine/loan/advice state persists across ticks and the year boundary | `MACHINE_DELIVERED` notice | NAV and score read the same persisted state | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyDeliveryNotices`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| 365-day durability | Fixed-seed run (`contractors-equipment-dealer`, standard, home_place_40, 365d/1,460 ticks) | Not executed | n/a | n/a | n/a | not probed | n/a | not probed |

## Trace

1. Every dealer tool is available only in its declared phase; the dispatcher
   rejects wrong-phase calls before validation.
2. All refusal branches return the input `state` unchanged: late order, tier
   qualification, duplicate equipment/machine/financing, insufficient cash,
   invalid option, unknown source/equipment/machine, stale advice.
3. Successful mutations post once and leave state that the invariant hub
   accepts; the Night pass validates the full hub and `runTick` validates
   summary invariants on every tick.
4. No source path mints cash or delivers a machine without a successful
   payment/underwriting step.
5. A 365-day run was not executed in this pass; the fixed probe frame is
   recorded in the README.

## Defects touching this stage

- **EQD-05 (Low):** the invariant hub does not flag a stale
  `tax_basis:<machineId>` after cancellation because that marker is not part of
  the checked machine seam.
- **EQD-03 (Low):** the idempotent replay branch is unreachable; duplicate safety
  is still enforced by `DUPLICATE_EQUIPMENT`.

## Evidence class

`source-verified`; the runtime durability item is **not probed**. Existing
entity-readiness tests call `assertStateInvariants` after the dealer operations
(committed-artifact, not executed).

