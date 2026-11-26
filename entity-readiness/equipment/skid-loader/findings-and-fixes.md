# Findings and fixes — skid loader (`skid_loader`)

Ranked: **1 Critical, 4 High, 5 Medium, 2 Low** (12 findings). All findings are `source-verified`; none is `runtime-probed`. No source-verified money mint or harness crash was found.

---

## SL-001 — Critical — `construct` work orders never change structure condition or resale

**Where / evidence (source-verified):** `catalog/equipment.ts#EQUIPMENT_OPERATIONS:28` and `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:32` advertise `construct`; `tools/registry/scheduler.ts#start_work_order:272-286` and `tools/registry-work-orders.ts#createOperationWorkOrder:184-420` accept it but require a `fieldId` (`:192-196`) and never accept a `structureId` (no `structureId` anywhere in work-order tools or scheduler); `engine/scheduler/work-orders.ts#completeWorkOrder:1100-1112` only releases `machineId`/`operatorId`; `engine/scheduler/index.ts:1611-1692` calls `applyFieldOperationCompletion` (`engine/crop-operations.ts:1000+`, no `construct` branch) and `applyCropWorkOrderCompletion` only when `effectData !== undefined`. Result: the loader burns hours/fuel/wear but no structure is read or written.

**Fix:** Add a `construct` completion branch in `engine/crop-operations.ts#applyFieldOperationCompletion` that reads `order.effectData.structureId`, applies a bounded condition/resale gain through a single engine helper in `engine/infrastructure-assets.ts` (mirroring `applyStructureWeatherDamage`'s canonical write), and posts the resale uplift once; extend `tools/registry-work-orders.ts#createOperationWorkOrder` to accept `structureId`/`structure_id`, validate it against `state.structures`, and reject with `UNKNOWN_STRUCTURE` unchanged; add `structureId` to `tools/input-schema-fallbacks.json#start_work_order`.

**Positive regression:** Create `start_work_order operation:'construct', structureId:<damaged bin>`, activate with the loader and an operator, advance to completion: `structure.condition` and `structure.resaleValueCents` increase exactly once, `failedStorageSpoilageFactor` falls for that bin, and cash/NAV post once.

**Negative regression:** Unknown `structureId` → `UNKNOWN_STRUCTURE`, no order appended, no cash/hours/condition change; a construct order without a structure target → `VALIDATION_ERROR`; a second completion of the same order id → `AUCTION_CLOSED`-style terminal guard, no double uplift.

---

## SL-002 — High — `repair_structure` is not a consumer of loader construction work

**Where / evidence (source-verified):** `tools/registry/machinery-repair.ts#repair_structure:300-393` takes only `structureId` and `conditionGain`; no `machineId`, `workOrderId`, capability or completion check. Any agent with cash can raise a building's condition/resale without buying, binding or completing a loader. `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343-404` is the only structure write-down authority; `failedStorageSpoilageFactor:306-311` is live.

**Fix:** Require a completed `construct` work order bound to the loader for the structure (or route `repair_structure` through the new `SL-001` completion helper so it is `machineId`-derived and cannot be called standalone); add a `PRECONDITION_FAILED` rejection naming `start_work_order`/`activate_work_order` when no qualifying order exists. Keep the resale-proportional cost engine-derived.

**Positive regression:** With a completed loader construct order on that structure, `repair_structure` raises condition/resale once and the spoilage factor drops.

**Negative regression:** Without a completed loader order (or with an order bound to a different machine) the tool returns `PRECONDITION_FAILED`, leaves structure, cash and ledger unchanged, and names `start_work_order`.

---

## SL-003 — High — Per-machine capability is not enforced; `construct`-only scope is not real

**Where / evidence (source-verified):** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` builds a **fleet-wide** capability set (`:108-118`) and admits any machine if any catalog entry has the operation; only spray/harvest check the bound machine (`:122-140`). Used by both `activate_work_order` (`tools/registry-work-order-activation.ts:563`) and auto-dispatch (`scheduler/index.ts:703,994`). Consequence: a combine/tractor can run `construct`; the skid loader can bind `till`/`plant` etc.

**Fix:** In `machineCapabilityVerdict`, require `boundEquip.capabilities.includes(order.operation)` for every operation when `boundEquip !== undefined` and the catalog is available; keep the fleet-wide `NO_CAPABLE_EQUIPMENT` check as a secondary diagnostic; return a machine-specific code with the machine id.

**Positive regression:** Loader (capabilities `['construct']`) activates a `construct` order; it is refused for `till`.

**Negative regression:** A tractor bound to a `construct` order gets `NO_CAPABLE_EQUIPMENT` with unchanged work order; direct engine callers with no catalog remain neutral (`:105`).

---

## SL-004 — High — No skid-loader attachments; advertised 0.5 h / 8 kph switch is not charged

**Where / evidence (source-verified):** `catalog/data/equipment.json` has no bucket/blade/fork entries (machine `skid_loader` at `:410-435`; only four `construct` capabilities at `:427,817,844,871`, the latter three being tmr_mixer/milking_parlor/bulk_tank). `configure_machine` rejects an unknown `attachmentId` as `IMPLEMENT_INCOMPATIBLE` (`tools/registry/machinery-configure.ts:73-88`). `engine/machinery.ts#ATTACH_SWITCH_HOURS:431` and `#SWITCH_TRAVEL_KMH:436` are computed at `:514-520`, but `machinery-configure.ts:366-391` only adds `switchKm` to a bound order's distance; `switchHours` is returned as response data only.

**Fix:** Add catalog attachment entries (bucket/blade/forks) with `capabilities: ['construct']` and compatible mount so `checkMachineConfigure` can stamp distinct states; in `configure_machine`, charge `switchHours` to the bound order's `progressHours`/machine `engineHours` (and post any labour/fuel) when a live order exists, and keep `plannedOnly: true` when none exists.

**Positive regression:** Switching bucket→blade on a bound loader order deducts 0.5 h and 4 km, stamps `attachmentId: blade`, and `get_machinery_status` shows the new attachment.

**Negative regression:** A non-construct attachment or unknown id → `IMPLEMENT_INCOMPATIBLE` with unchanged machine/order; a yard-only switch reports `plannedOnly: true` and posts no hours.

---

## SL-005 — High — Leased machines are not stamped `leased`, so the auction exclusion is dead

**Where / evidence (source-verified):** `tools/registry/machinery.ts#lease_machine:785-811` mints the machine without a `leased` key (only the response `data` at `:821` says `leased: true`). `tools/registry/machinery-auction.ts#list_machine_auction:44-50` checks `machine.leased === true`, so the guard never fires; `sell_machine` (`machinery.ts:511-631`) has no leased guard at all. Leased machine basis is 0 (`resaleValueCents: 0`, `fullConditionValueCents: 0` at `:793-794`).

**Fix:** Stamp `leased: true`, `leaseExpiryYearIndex`/`leaseExpiryDay`, and a real zero-ownership basis on the leased machine record in `lease_machine`; add a `LEASED_MACHINE` guard to `sell_machine` with `enablingTool` for lease buyout/return; ensure `machineBookValueCents` and `machineSaleQuoteCents` stay zero for leased units so no NAV leaks.

**Positive regression:** After `lease_machine`, `list_machine_auction` and `sell_machine` both return `LEASED_MACHINE` and leave machine, cash and ledger unchanged.

**Negative regression:** A bought unit (`used: false`) has no `leased` stamp and can be listed/sold; the auction still nets 3% + 15,000¢ and posts once.

---

## SL-006 — Medium — Yard repair skill and 4 crew-hours are bypassable

**Where / evidence (source-verified):** `tools/registry/machinery-repair.ts:94-116` only checks `found.skill < 0.5` inside the branch `workerId.length > 0 && workerId !== 'W-owner'`; `:200-216` only calls `updateWorkerDay(..., REPAIR_YARD_LABOUR_HOURS)` when `worker !== undefined`. Omitting `workerId` (or using `W-owner`) skips both, while still receiving the half-price yard quote (`:193-196`) and parts consumption (`:119-157`).

**Fix:** For `vendor === 'yard'`, require an explicit employed, non-injured, rested hired worker with `skill >= 0.5` (return `INSUFFICIENT_SKILL`/`NO_OPERATOR` otherwise) and always debit the 4 crew-hours (owner path should apply an equivalent owner-exposure/fatigue record rather than skipping work).

**Positive regression:** Yard repair with a skilled hired worker consumes a spare-parts lot, 4 h, half the cash quote, and sets downtime with yard discount.

**Negative regression:** Omitted `workerId`, `W-owner`, or skill 0.4 → `INSUFFICIENT_SKILL`/`NO_OPERATOR`, no parts consumed, no cash posted, machine unchanged.

---

## SL-007 — Medium — Used-unit resale minted on simple condition scaling

**Where / evidence (source-verified):** `tools/registry/machinery.ts:441-445` sets `resaleValueCents = round(usedPrice × condition / 100)`, while the canonical basis `engine/machinery.ts#realisticResaleValueCents:305-315` also applies hours/age depreciation and the 0.25 used-sale haircut. The minted 1,575,000 × 58/100 = 913,500¢ therefore overstates the realizable basis and initial NAV.

**Fix:** In `buy_machine`, mint `resaleValueCents` via `realisticResaleValueCents` using the minted condition (58) and hours (2000), and set `fullConditionValueCents` from the same canonical basis (`used_price_cents`); keep the purchase cash charge from the catalog used price.

**Positive regression:** Buying a used skid_loader posts 1,575,000¢ cash/equipment and reports a resale quote below the simple condition-scaled figure; NAV matches the canonical basis.

**Negative regression:** A new unit (`used: false`) still mints condition 100 / 0 h with resale from the full-price basis; no double haircut across buy and later sale.

---

## SL-008 — Medium — Attachment compatibility check is caller-optional

**Where / evidence (source-verified):** `engine/machinery.ts#checkMachineConfigure:498-509` only checks `implementCapabilities.includes(operation)` when the caller passes both `operation` and an attachment with `implementCapabilities`. `tools/registry/machinery-configure.ts:64,143-153` defaults `operationArg` to `undefined`, so an attachment whose capabilities do not include the intended operation can be stamped. No construct-order attachment requirement exists.

**Fix:** Derive the operation from the machine's bound active work order (or require `operation` whenever `attachmentId` is supplied) in `configure_machine`, and make `checkMachineConfigure` fail closed when an attachment is supplied and the operation cannot be resolved; return `IMPLEMENT_INCOMPATIBLE` with the missing-operation reason.

**Positive regression:** Attaching a non-construct implement with `operation:'construct'` returns `IMPLEMENT_INCOMPATIBLE`; attaching a construct-capable bucket succeeds.

**Negative regression:** Omitting `operation` while switching an attachment on a loader bound to a live order does not silently succeed; state unchanged on rejection.

---

## SL-009 — Medium — Cold-start refusal is not a distinct gate

**Where / evidence (source-verified):** `engine/machinery.ts#coldStartFailureRisk:998-1004` yields 0.25 for summer diesel in a freeze, but the only production consumer adds it to breakdown probability in `engine/machinery-system.ts:182-185,215`. There is no `COLD_START_REFUSED` activation code and no requirement to switch to winter diesel or lay up before cold work; the prompt's "cold-start refusal" is therefore advisory-plus-hazard, not a refusal.

**Fix:** Add a pre-dispatch check in `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` using persisted `machine.winterDiesel`, `machine.fuelTankL`, seasonal temperature and `coldStartFailureRisk`; return `COLD_START_REFUSED` with `enablingTool: 'refuel'` (grade winter) or `lay_up_machine`.

**Positive regression:** A summer-diesel loader on a freezing day with a bound order is refused with `COLD_START_REFUSED` naming `refuel`; after winter refuel the same order activates.

**Negative regression:** A winter-diesel or laid-up loader is unaffected; rejection leaves work order, tank, cash and condition unchanged.

---

## SL-010 — Medium — Empty tank gates work only after progress

**Where / evidence (source-verified):** `engine/machinery-system.ts:253-258` flags `dry` after `machineFuelBurnL`, and `:276-288` pauses the order with `'machine refuel — tank dry'`. `machine-capability.ts:68-220` has no fuel precondition, so an empty-tank loader can be activated and progress (and accrue wear) before the pause.

**Fix:** Add a fuel precondition to `machineCapabilityVerdict` (and the scheduler auto-dispatch path) using `machine.fuelTankL`, `FUEL_TANK_RESERVE_L` and estimated order hours; return `FUEL_EMPTY` with `enablingTool: 'refuel'` before any progress, while keeping the existing post-progress pause as a defensive fallback.

**Positive regression:** Activating a loader with `fuelTankL <= 5` on a construct order returns `FUEL_EMPTY`; after `refuel` the order activates and progresses.

**Negative regression:** A loader with adequate fuel is unaffected; the rejected call posts no fuel cost, wear, hours or condition change.

---

## SL-011 — Low — 500 km service trigger does not apply to the loader

**Where / evidence (source-verified):** `engine/machinery.ts#machineServiceOverdue:406-408` is hours-only; `#MACHINE_SERVICE_DISTANCE_KM:338` is documented as truck distance (`:405`), and the odometer seam `#recordMachineDistanceKm:1375-1390` returns unchanged state outside `realism_v1` (`machinery-system.ts#applyMachineOdometer:973-988`). A `standard` skid loader never accumulates km.

**Fix:** Either document the 500 km branch as truck-only in the loader-facing docs/schema description, or add a loader-equivalent distance seam populated from `configure_machine#SWITCH_TRAVEL_KMH` and construct travel and wire it into `machineServiceOverdue`.

**Positive regression:** (If wired) a loader reaching 500 km triggers `shop:due_service` even below 100 h.

**Negative regression:** (If documented) a loader at 0 km and <100 h does not spuriously trigger service; current `standard` hashes stay unchanged.

---

## SL-012 — Low — Published/fallback price and identity drift

**Where / evidence (source-verified):** `engine/fuel-pricing.ts# DIESEL_PRICE_CENTS_PER_L:10` = 120¢/L is the fallback, but the shipped catalog publishes 118¢/L (`catalog/data/products/fuel.json:9`) and `engine/machinery.ts#dieselQuoteCentsPerL:843-874` prefers the catalog value. `catalog/data/equipment.json:817,844,871` assigns `construct` to tmr_mixer, milking_parlor and bulk_tank, so the loader is not the only construct-capable unit. `machinery-auction.ts:44-50` references a `machine.leased` field no tool writes (`SL-005`).

**Fix:** Reconcile the prompt/catalog price statement to 118¢/L (or reprice the catalog to 120) in `fuel-pricing.ts` and docs; scope the loader-specific audit text to "a construct-capable machine" where appropriate; stamp `leased` (`SL-005`) so the published guard is live.

**Positive regression:** A `refuel` quote reads exactly the catalog 118¢/L plus 15¢/L delivery and bulk tier; `list_machine_auction` honours `leased: true`.

**Negative regression:** Removing the catalog product still falls back to the documented constant without changing integer-cent guarantees.
