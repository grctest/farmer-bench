# Stage 6 — Marketing

## Intended behavior

The crops agent sells graded lots for cash: `sell_spot` by lot id, `settle_elevator`, forward contracts, and limit orders, with freight and moisture dockage. `lat.md/events-markets#Markets and prices` says `sell_spot` settles the explicitly graded lot by id through `sellSpotLot` so grade/drying/inventory math cannot split across lots; `lat.md/marketing-channels#Forward contracts and collections` and `#Elevator and freight` describe contract settlement and elevator scale tickets/freight/dockage; `lat.md/enterprise-economics#Chains and sale paths` says sale paths resolve a lot's settled value. `lat.md/tool-catalog#Markets and logistics` requires `sell_product` to return a helpful redirect for crop products, not an opaque `NOT_FOUND`.

## What works now

- `sell_spot` is registered and settles by graded lot id using the settled-price path (`src/farmbench/tools/registry/markets.ts:42,442-452`; `market-sale-paths.ts#settledLotPriceCents:104`). **F-08 is FIXED.**
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:528`), `sign_marketing_contract` (`markets.ts:795`), `place_limit_order` (`markets.ts:765`), `get_elevator_slots` (`foundation.ts:120`), `sell_spot` with `scheduleHaul:true` are all registered and functional. Elevator freight/scale-ticket math is in `elevator.ts#buildSettlementTicket`, `#elevatorSettlementCents` (the legacy `gradeDiscountTableCents` lookup at `elevator.ts:259-267` is **not** the live settlement path — `lat.md/marketing-channels#Elevator and freight`).
- **F-19 redirect verified:** seed-1 probe `sell_product({product:'corn', quantity:1})` → `VALIDATION_ERROR {reason:'crop products are sold through the crop-sale tools', redirect:['sell_spot','settle_elevator']}` (`markets.ts:1103-1104`). The crop agent gets a helpful route instead of `NOT_FOUND`.
- **F-10 FIXED:** the `ELEVATOR_REJECTED` result now includes a `manage_storage`/`dry_batch` recovery hint with a target moisture (stage 5).
- **N-01 FIXED:** the scripted driver dries and hauls before selling (`scripted.ts:563-595`); seed-1 `choresRejected: 0`, so crop revenue settles.

## What is broken or missing now

- **F-06 (High, still-open but advisory): `scheduleHaulBooking` is not exposed as a tool.** `listTools()` (seed 1) confirms `schedule_haul_booking` / `scheduleHaulBooking` NOT_REGISTERED; the helper is internal (`logistics.ts#scheduleHaulBooking:175`). Mitigations now registered: `haul_load` (`logistics.ts:253`), `schedule_delivery` (`:450`), and `sell_spot` `scheduleHaul:true` (`scripted.ts:594` uses it). The originally documented action name remains a discovery trap for a text-only agent following the prompt verbatim.
- **F-11 (Medium-High, still-open):** no real price/supplier view (stage 1/2), so forward-contract and limit-order pricing decisions lack a discoverable input-market reference.
- **N-05 (Low, still-open):** duplicate `gradeDiscountCents` alias (`elevator.ts:267` and `market-sale-paths.ts`), plus `src/farmbench/engine/commands.ts#executeCommand` remains intentionally unwired so `get_advice` does not auto-file operations-log entries. Cosmetic/intentional.
- Grade settlement for emitted grades is complete (F-09 FIXED) with a safe default; no remaining value-destruction defect in the sale path.

## Exact fixes

1. **F-06:** register `schedule_haul_booking` in `logisticsToolEntries` wrapping `scheduleHaulBooking` with `{lotId|fieldId, destination, day}`, **or** update `prompts/03-crops-only-farmer.md` stage 6 and `lat.md/marketing-channels#Elevator and freight` to name the supported `haul_load` / `schedule_delivery` / `sell_spot scheduleHaul:true` surface.
2. **F-11:** implement the catalog-backed `get_input_market` view (stage 1) so marketing has a discoverable price basis.
3. **N-05:** remove the duplicate `gradeDiscountCents` alias after confirming no importers; leave `executeCommand` unwired unless advice-logging is a product decision.
