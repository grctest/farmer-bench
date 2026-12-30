# Stage 5 — Booking, lead time and capacity

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

New-machine lead times are integer days published per catalog row (values in
the catalog are 0, 7, 14, 21, 28, 35 and 42) and counted from the order clock,
not the prompt's simplified tier table. Used machines are immediate at
condition 58 / 2,000 hours. There is no artificial dealer capacity limit on
orders (only the finite auction listing cap), and repeated identical requests
cannot double-order or double-charge because the second one is refused as
`DUPLICATE_EQUIPMENT`. The advertised idempotent-replay branch is dead, however,
because the order key embeds the newly issued machine id (EQD-03).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Lead time by item | `buy_machine` returns `leadTimeDays`; `get_machinery_status` returns `equipmentCatalog[].leadTimeDays` | `buy_machine` order 44, phase `M/A/E` | `equipmentLeadTimeDays(equipment)` reads catalog `lead_time_days`; fallback `specialist/T3 = 28`, `T2 = 14`, otherwise `0` | Stamped `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` | Queue position and `delivered` in the response/status | n/a | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#FALLBACK_LEAD_TIME_DAYS`; `src/farmbench/catalog/data/equipment.json` | source-verified |
| Integer days through `runTick` | Same | Scheduler and Night run per tick | `dayOrdinal(yearIndex, day) = yearIndex * 365 + day`; `machineDelivered` compares `today >= availableOrdinal` | `availableYearIndex/Day` persists across ticks and the year boundary | `applyDeliveryNotices` on Night tick | n/a | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery.ts#dayOrdinal`, `#machineAvailableOrdinal`, `#machineDelivered` | source-verified |
| Used immediacy | `buy_machine` `used: true` | Requires a finite `used_price_cents` | `leadTimeDays = 0`, `condition 58`, `engineHours 2000`; no availability stamp | Used machine live at once | `delivered: true`; `leadTimeDays: 0` | Used price charged | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS` | source-verified |
| Dealer capacity | No order cap; the only cap is `FOUNDATION_BOUNDS.maxMachineAuctions` on live auction lots | `list_machine_auction` checks the live listing count | n/a for orders | Orders unlimited by dealer; auction live lots bounded | `AUCTION_LIMIT_EXCEEDED` names the cap and enabling tool | n/a | `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`; `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` | source-verified |
| Duplicate order safety | Repeated `buy_machine` for the same equipment | Phase/cash gates repeat | After the first purchase, `duplicateEquipmentAcquisition` is true → `DUPLICATE_EQUIPMENT`; a duplicate `machineId` (never caller-authoritative) cannot collide because ids are issued from `nextMachineId` | No second machine, no second charge (refusal returns the input state) | `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'`; `ignoredArgs` echoes a forged `machineId` | No extra ledger entry | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `#duplicateEquipmentAcquisition`, `#equipmentOrderKey`, `#withEquipmentOrderMarker`; `src/farmbench/core/ids.ts#nextMachineId` | source-verified |
| Idempotent replay | `buy_machine` response may include `idempotentReplay: true` | Same | Replay marker is looked up with the key including `machineId = nextMachineId(state)`. After a successful purchase the old machine id (and the marker referencing it) raises the sequence, so the next key does not match the stored marker. The replay branch is therefore unreachable in a natural re-call; the test fabricates a marker with the next id. | Marker stored in `programsState.applications` as `equipment_order:<key>:<machineId>` | `idempotentReplay` effectively never true | Duplicate refusal still prevents double charge | `src/farmbench/tools/registry/machinery.ts#equipmentOrderKey`, `#withEquipmentOrderMarker`; `src/farmbench/core/ids.ts#nextMachineId` | source-verified |
| Horizon guard | Late long-lead order | `buy_machine` | `arrivalOrdinal > dayOrdinal(yearIndex, 365)` → `LEAD_TIME_EXCEEDS_HORIZON` | No state change | Clear code | No charge | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |

## Trace

1. `buy_machine` resolves the catalog row, applies the tier qualification gate,
   parses options, computes the integer `leadTimeDays` (`0` for used), and
   checks the horizon (`LEAD_TIME_EXCEEDS_HORIZON`).
2. It issues `machineId` from the persisted ids, computes the order marker,
   checks for a replay, then refuses a duplicate equipment id
   (`DUPLICATE_EQUIPMENT`) or duplicate machine id (`DUPLICATE_MACHINE`).
3. On success it stamps `availableYearIndex/Day` (new) and persists the machine;
   the `deliveryQueuePosition` reports the undelivered depth.
4. The Night machinery pass emits `MACHINE_DELIVERED`; the arrival predicate is
   the same `machineDelivered` used by scheduler capacity and activation.

## Defects touching this stage

- **EQD-03 (Low):** advertised same-day idempotent replay is unreachable; the
  duplicate safety property is met by `DUPLICATE_EQUIPMENT` instead.
- **EQD-07 (Low, documentation):** "by tier" lead times are actually per catalog
  row and the fallback table has only 28/28/14/0.

## Evidence class

`source-verified`, plus one `committed-artifact` note about the ED-08 test
fabricating the replay marker. No runtime probe.

