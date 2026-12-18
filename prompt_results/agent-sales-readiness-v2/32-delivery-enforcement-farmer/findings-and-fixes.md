# Findings and fixes - delivery enforcement

**Verdict: READY-WITH-GAPS.** The delivery-required path is real and settles when it is reached, but the run-level mandate is bypassed by a private flag in `sell_spot`, the model-visible schema omits the delivery controls, and several readouts and helpers around the seam are dead or misleading.

Severity is about an AI agent's ability to run this delivery-gated farm through the public tool surface, not about farm profitability.

---

## H32-01 [High] `sell_spot` bypasses the run-level delivery mandate in every default run

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (`hasDeliveryInfrastructure` `:84-100`, gate `:288-293`) versus `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` (`:269-300`).
- **Why:** the run authority returns true for `configId === 'standard'` (`:278`), and `buildStartingState` always sets `configId: 'standard'` with no `elevator` seam (`src/farmbench/engine/scenario.ts:769`, `:767-816`). The private copy omits the `standard` case (and `extendedSystems.delivery.enforcement`), so `noHaulInfrastructure` is true and `enforceDelivery` is forced to false. The `DELIVERY_REQUIRED`, queue-deferral and `scheduleHaul` branches are never evaluated. The result then echoes the local decision as `deliveryEnforcementEnabled: false` (`:951`).
- **Live-caller chain:** `sell_spot` -> `hasDeliveryInfrastructure` (false) -> `enforceDelivery=false` -> direct `sellSpotLot`. In the same run `effectiveDeliveryEnforcement` (`src/farmbench/tools/registry/logistics.ts:274-280`) -> `deliveryEnforcementEnabled` (true) is used by `settle_elevator` and echoed by `haul_load`.
- **Probe (seed 1):** `deliveryEnforcementEnabled(state)` true; `sell_spot {lotId, quantity:10}` -> `OK`, enforcement echo **false**, cash +4,589, lot 100 -> 90. Same state, `settle_elevator` -> enforcement echo **true**, net 4,610.
- **Fix:** delete `hasDeliveryInfrastructure` and `noHaulInfrastructure`; compute `const enforceDelivery = effectiveDeliveryEnforcement(state, input['enforceDelivery'])`. If delivery is meant to be opt-in, remove the `standard` branch from `deliveryEnforcementEnabled` instead and add a real run-config switch. Keep exactly one authority.

## H32-02 [High] The provider-facing `sell_spot` schema omits the sale and delivery controls

- **Where:** `src/farmbench/tools/registry.ts#fallbackInputSchema` / `#mutationToolArgKeys` (`:392-413`, `:435-465`); `src/farmbench/tools/input-schema-fallbacks.json` (`sell_spot` row); `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`.
- **Why:** the generated JSON table knows `lotId`, `quantity`, `scheduleHaul`, `enforceDelivery`, `truckId`, `signalRef`, `deliveryDay` and `destination`, but `mutationToolArgKeys` keeps only keys whose words appear in the tool description. The `sell_spot` description names none of them, so a schema-bound provider cannot express a lot, a quantity or any delivery control. Raw dispatch still accepts them because mutation tools validate against the whole markets domain schema (`registry.ts:876-903`), which hides the defect from direct callers.
- **Probe (seed 1):** `findTool('sell_spot').inputSchema.properties` = `action, cancelFeeCents, crop, cropLoadPct, crop_id, crops, dryingTempC, feeCentsPerUnit, maturityMoisturePct, moisturePct, neighbouringCrop, shrinkPct, soilMoistureMm, spotCheck, verb, dry_run`. A call with `lotId`/`quantity` works only because dispatch is permissive.
- **Same class:** `get_elevator_matrix` advertises "lot or crop/quantity" but its read schema keeps `crop_id`/`lot_id`/`buyerId` only - `bushels`/`quantityBu` are rejected (`VALIDATION_ERROR: must NOT have additional properties`, probed) because `readToolArgKeys` drops non-id keys (`registry.ts:346-389`).
- **Fix:** give `sell_spot` (and `get_elevator_matrix`) a hand-written `inputSchema` or add them to the projected required/handler surface so the handler's real arguments are model-visible; then add a parity check that the provider schema covers every `stringArgAny`/`numberArg` key the handler reads. Do not rely on description-word filtering for settlement tools.

## M32-01 [Medium] Two settlement paths pay different amounts for the same delivered lot

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (`:757-785`, friction `:790-825`) versus `src/farmbench/tools/registry/logistics.ts#settle_elevator` (`:1923-2035`).
- **Why:** a lot in elevator storage can settle through either tool. `sell_spot` uses `sellSpotLot` plus tool friction and skips the inspection/bin-mixing/malting ticket; `settle_elevator` builds the full ticket and reconciliation. Nothing documents which is authoritative.
- **Probe (seed 1, same day, identical delivered lots):** dry No. 1, 10 bu: `sell_spot` 4,589c vs `settle_elevator` 4,600c. Wet `sample` 20% moisture, 10 bu: `sell_spot` 2,694c (drying 300) vs `settle_elevator` 3,246c (drying 400) - a 552c divergence.
- **Fix:** route delivered-lot sales through one helper (make `sell_spot` delegate to the elevator ticket when the lot is at the elevator), or publish and reconcile the friction/ticket difference. Also require `quantityBu` on `settle_elevator` instead of defaulting to the whole lot (`logistics.ts:1607-1610`).

## M32-02 [Medium] The `scheduleHaul` route books without cost or next step, and bypasses receiving hours

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-390`; `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (`:593-787`, out-of-hours bypass at `:660-675` via the `allowOutOfHours=true` argument).
- **Why:** `DELIVERY_SCHEDULED` returns the work order and booking id but no `enablingTool`/`nextTool` and no freight/handling/queue estimate; the work order is `proposed` and needs `activate_work_order` (or a truck id). Because `sell_spot` is evening-only and `spot_elevator` receiving slots are morning/afternoon (`src/farmbench/catalog/data/markets/markets.json`), the convenience booking happens at an hour standalone `schedule_delivery` refuses with `OUT_OF_HOURS` (`logistics.ts:1313-1325`).
- **Probe (seed 1):** `sell_spot {scheduleHaul:true}` -> `DELIVERY_SCHEDULED`, `bookingId: DELIVERY-1`, `id: WO-001`, `status: proposed`, cash delta **0**. The later haul charged 777c freight.
- **Fix:** add `nextTool: 'activate_work_order'`, `bookingId` and `estimatedFreightCents`/`estimatedHandlingCents`/`estimatedQueueCents` to the payload; pass `allowOutOfHours = false` and return the next open receiving window (or justify and document the bypass).

## M32-03 [Medium] The refusal chain names the wrong first tool and loses structure at the second step

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:350-359` (`enablingTool: 'haul_load'`); `src/farmbench/tools/registry/logistics.ts#haul_load` `SLOT_REQUIRED` (`:1075-1087`).
- **Why:** for an undelivered lot with no booking the immediate missing action is `schedule_delivery`, not `haul_load`. Following the pointer yields `SLOT_REQUIRED` whose data has no `enablingTool` field at all - only a free-text reason.
- **Probe (seed 1):** `sell_spot` enforced -> `DELIVERY_REQUIRED {enablingTool:'haul_load'}`; `haul_load {lotId, fieldId, bushels, dest}` -> `SLOT_REQUIRED {dest, bushels, booked, reason}`; `haul_load {lotId, quantity}` -> `UNKNOWN_FIELD {fieldId:''}`.
- **Fix:** return `enablingTool: 'schedule_delivery'` (or both, ordered) on `DELIVERY_REQUIRED`, add `enablingTool: 'schedule_delivery'` to `SLOT_REQUIRED`, and make `fieldId` optional on `haul_load` by deriving it from the covering booking or the lot's field.

## M32-04 [Medium] The enforcement policy is not observable before acting, and the sale misreports it

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (no delivery-policy field anywhere in `observe*.ts`); `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:2015-2034`); `src/farmbench/tools/registry/markets-tool-sell-spot.ts:951`.
- **Why:** the agent learns the policy only from a tool result, and `sell_spot` reports its local decision rather than the run authority. `get_elevator_slots` and `get_market_standing` do not report it either.
- **Fix:** publish `deliveryPolicy: {enforced, source, requiresBooking, requiresHaul, receivingSlotsByBuyer}` on the market/logistics observation and in the elevator read tools; echo `deliveryEnforcementEnabled` from `effectiveDeliveryEnforcement` in every sale result.

## M32-05 [Medium] No public way to select the delivery-enforced scenario; the persisted seams are phantom and history-dependent

- **Where:** `src/farmbench/engine/market-system.ts:281-298`; `src/farmbench/engine/state/types.ts:297-311`; `src/farmbench/engine/run-config.ts`; `src/farmbench/engine/crop-haul.ts:684-686`; `src/farmbench/engine/elevator.ts:1237-1255`.
- **Why:** `deliveryEnforcement`, root `logistics.enforceDelivery`, `extendedSystems.delivery.enforcement` and `extendedSystems.marketSalePaths.deliveryEnforcement` are read but are not typed and have no writer; no run-config/CLI option sets enforcement; the only production `configId` is `standard`. The effective flag flips on after the first haul/settlement because `state.elevator` is then defined - so the "run-level" rule is actually history-dependent.
- **Probe (seed 1):** fresh run `state.elevator === undefined` -> `sell_spot` direct; staging `elevator: {tickets: 0}` -> `DELIVERY_REQUIRED`.
- **Fix:** add a real run-config option (and a typed `deliveryEnforcement` seam with a tool or config writer) if the scenario is meant to be selectable; otherwise delete the phantom branches and derive the flag only from documented state.

## M32-06 [Medium] The prompt's argument cheat-sheet for the delivery tools is wrong

- **Where:** `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` (`:159-209`; `haul_load: ['lotId','quantity']` `:195`, `schedule_delivery: ['lotId','quantity']` `:196`).
- **Why:** `schedule_delivery` reads `bushels`/`qty` (never `quantity`) and never reads `lotId` (`logistics.ts:1334-1341`); `haul_load` requires `fieldId` (`:952-958`). An agent following the prompt fails before doing anything.
- **Probe (seed 1):** `schedule_delivery {lotId, quantity:10}` -> `VALIDATION_ERROR {bushels:0}`; `haul_load {lotId, quantity:10}` -> `UNKNOWN_FIELD {fieldId:''}`.
- **Fix:** change the rows to `schedule_delivery: ['dest','bushels','deliveryDay']`, `haul_load: ['lotId','fieldId','bushels','dest','machineId','operatorId']`, and add a parity check between `CORE_TOOL_ARGUMENTS` and the handler reads.

## M32-07 [Medium] `sell_spot`'s late-window accounting is dead code

- **Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts:857-902`.
- **Why:** `dueDay`/`dueYearIndex` are set to the current clock, then `deliveryWindowMissed(dueDay, dueYearIndex, state.clock.day, state.clock.yearIndex)` compares the clock with itself - always false. `daysLate` is always 0 and the standing write at `:882-902` can never run; `deliveryWindowMissed`/`deliveryDaysLate` in the result are therefore always false/0.
- **Fix:** derive the due date from the consumed booking (or the delivery item) and evaluate the miss against the current clock, or delete the branch and the misleading result fields.

## M32-08 [Medium] The elevator matrix advertises receiving capacity that the booking gate refuses

- **Where:** `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (`:151-166`) and `#receivingDestinationCapacities` (`:174-189`) versus `#schedule_delivery` capacity check (`:1346-1379`).
- **Why:** the readout subtracts only the farm's own `bookedDeliveryBu`, while the booking gate also subtracts `competitorQueueBuForDay` from the NPC arena. On seed 1 the NPCs occupy the shared elevator every day, so the matrix overstates free capacity.
- **Probe (seed 1, day 1):** matrix `spot_elevator remainingBu: 5000`; `schedule_delivery {dest:'spot_elevator', bushels:10}` -> `SLOT_FULL {booked:5000, npcBookedBu:5000, capacityBu:5000, nextAvailableDay:8}`.
- **Fix:** include `competitorQueueBuForDay(state, day)` in `remainingReceivingBu` (and report the NPC share separately), exactly as the booking gate does.

## M32-09 [Medium] The whole sales observation slice is pruned away by a 900-character budget

- **Where:** `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (`:82-92`), `SALES_SLICE_CHAR_BUDGET` (`:48`) and `SALES_SLICE_PRUNE_ORDER` (`:51-69`); built at `src/farmbench/engine/observe-views.ts:5338`.
- **Why:** the budget is 900 characters for the entire sales projection, and the prune order deletes `buyerTerms` first, then `marketing`, `contracts`, `elevator`, ... `saleableLots` last. A normal inventory makes `saleableLots` alone exceed the budget, so everything - including the buyer-terms and elevator readouts - is deleted and the function returns `undefined`. The agent never sees the sales context the type promises.
- **Probe (seed 1):** `buildSalesObservationSlices(state)` and `buildObservation(state).sales` are both `undefined` on the opening state and with an extra 100 bu corn lot.
- **Fix:** raise the budget or prune detail inside `saleableLots` before deleting whole slices; always keep `elevator` and `buyerTerms` when the domain is active.

## L32-01 [Low] The `delivery_miss:` funds seam has readers and no writer

- **Where:** `src/farmbench/engine/market-system.ts#deliveryMissKey` (`:1004-1006`) and `#deliveryMissPenaltyCents` (`:1009-1016`); `src/farmbench/engine/buyer-standing.ts:179-186`; `src/farmbench/engine/direct-channels.ts:171`; `src/farmbench/engine/market-sale-paths.ts:634`.
- **Why:** the Night miss pass charges cash and moves `counterpartyStanding` directly (`market-system.ts:1040-1116`) but never records missed bushels under `delivery_miss:<buyer>`. Repo-wide grep finds writers only in tests. `deliveryMissPenaltyCents` has no production caller.
- **Probe (seed 1):** `deliveryMissPenaltyCents({}, 'spot_elevator')` 0; with staged `{'delivery_miss:spot_elevator': 100}` 800 - but nothing stages it.
- **Fix:** either write the key in `applyDeliveryWindowMisses` (and clear it on settle, as `settle_elevator` already tries at `logistics.ts:2043-2046`) or remove `deliveryMissPenaltyCents` and the miss-funds reads from standing/direct channels.

## L32-02 [Low] `buyerTermsOverrides` is read but never written

- **Where:** `src/farmbench/tools/registry/logistics.ts#engineBuyerTermsOverrides` (`:323-345`).
- **Why:** it reads `extendedSystems.marketSalePaths.buyerTermsOverrides`, a field that is not typed (`state/types.ts:297-311`) and has no writer anywhere in `src`; the override map is always empty.
- **Fix:** remove the dead seam or add a typed writer (engine-owned terms already come from `deriveBuyerTerms`).

## L32-03 [Low] A booked delivery deadline carries no enabling tool

- **Where:** `src/farmbench/engine/observe-alerts.ts#scheduledDeadline` (`:546-572`), consumed by `observe-views.ts:5120-5128`.
- **Why:** `kind: 'delivery'` rows get a due day but no `enablingTool`, so the agent sees the obligation without `haul_load`/`schedule_delivery`. Only contractor bookings and grant payments get hints.
- **Fix:** add `enablingTool: 'haul_load'` (with `nextTool: 'schedule_delivery'` when no booking exists) to delivery deadlines.

## L32-04 [Low] The committed persona lens for this prompt does not exercise delivery enforcement

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1330-1333` (`marketLens('32-delivery-enforcement-farmer', 'market.corn price', 515, 300, ['delivered','defaulted'])`), with `marketLens` at `:718-744`.
- **Why:** the lens only sets the corn market price to 515 vs 300 on a stocked lot and runs the same sale steps; it stages no booking, haul, elevator or `deliveryEnforcement` state, so both arms take the default direct sale and the measured cash delta is pure price sensitivity. The arm labels `delivered`/`defaulted` imply a delivery experiment that is not there.
- **Fix:** build a real paired lens that stages `elevator`/`deliveryEnforcement` (or a booking plus haul) in the careful arm and a direct sale in the control arm, and measure cash plus buyer standing.

---

## Verified working

- **source-verified** `deliveryEnforcementEnabled` is state-derived and escalate-only; a caller `false` cannot disable it (`market-system.ts:269-300`).
- **runtime-probed** With `elevator` staged, `sell_spot {enforceDelivery:false}` still returned `DELIVERY_REQUIRED`; the refusal itself does not echo the ignored `enforceDelivery:false` in `ignoredArgs` (the echo exists only on a successful sale, `markets-tool-sell-spot.ts:859-864`).
- **runtime-probed** `DELIVERY_REQUIRED` returns the unchanged state: cash delta 0, lot quantity unchanged.
- **runtime-probed** Full enforced chain: booking -> haul (freight 777c) -> received elevator lot -> settlement (4,690c), booking consumed, work order completed.
- **runtime-probed** Caller prices never settle: `sell_spot` rejects with `CALLER_PRICING_IGNORED`; `settle_elevator` echoes `priceCentsPerBu`/`basisCentsPerBu`.
- **runtime-probed** A missed delivery window posts 8c/bu to cash, removes the booking and docks buyer standing (70 -> 63 for 2 days late), live from the nightly market pass.
- **source-verified** Settlement is once-only (`elevatorSettlementTicketId`, `ALREADY_SETTLED`) and fails closed on ticket/cash variance (`SETTLEMENT_RECONCILIATION_FAILED`).
- **source-verified** Per-buyer receiving keys and capacities are exposed by `get_elevator_matrix` and enforced by `schedule_delivery`/`haul_load`.
