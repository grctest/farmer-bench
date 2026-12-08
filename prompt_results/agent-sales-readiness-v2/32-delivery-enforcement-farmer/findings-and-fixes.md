# Findings and fixes - 32

Severity counts: **Critical 0, High 1, Medium 2, Low 1.**

Enhanced counts: **Critical 0, High 1, Medium 3 (2 original + 1 new), Low 1.** Dispositions: 4 confirmed, 0 corrected, 0 invalidated, 1 new.

Summary: the delivery-required gate is real but is bypassed in the default standard run by a duplicate local helper; the setting is not observable, the rejection is not actionable, and an unknown lotId also skips the gate.

## D32-1 - Default standard run silently settles direct, bypassing the delivery mandate (High)

- **Evidence class:** source-verified (source-derived conclusion; not runtime-probed).
- **Where:** `sellSpotToolEntries` [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] `hasDeliveryInfrastructure` 83-97 and gate 284-289; `deliveryEnforcementEnabled` [[src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled]] 253-284 (line 262 returns true for `standard`); standard scenario [[src/farmbench/engine/scenario.ts]] line 764 (`configId: 'standard'`) with no elevator/`marketSalePaths` (796-811).
- **Why it matters:** the run-level rule says delivery is mandatory, but `sell_spot` has its own copy of the gate that does not recognize `configId === 'standard'`, so `enforceDelivery` is false and cash posts at the offer with no booking or haul. The agent is never told delivery was required. This is the exact "run-level seam" the lens targets.
- **Exact fix:** delete `hasDeliveryInfrastructure` and set `const enforceDelivery = effectiveDeliveryEnforcement(state, input['enforceDelivery']);` (logistics.ts:280-286) at markets-tool-sell-spot.ts:284-289. If the local helper must stay, add `if (state.configId === 'standard') return true;` to it and keep it in sync with `deliveryEnforcementEnabled`.
- **Positive regression:** in a default seed-42 standard run, `sell_spot` on an undelivered lot returns `DELIVERY_REQUIRED` (or schedules a haul) and cash is unchanged until `settle_elevator`.
- **Negative regression:** a run with no delivery infrastructure and a non-standard config, where `deliveryEnforcementEnabled` is false, still settles direct.

Re-verified: `deliveryEnforcementEnabled` market-system.ts:253-284 returns true for `standard` at 262; scenario.ts:762-811 builds `configId: 'standard'` with `extendedSystems` containing only `wellbeing` (no elevator, no `marketSalePaths`); `hasDeliveryInfrastructure` markets-tool-sell-spot.ts:83-97 still omits the `standard` check and drives the gate at 284-289. (source-verified)

## D32-2 - Delivery enforcement is not exposed in observation (Medium)

- **Evidence class:** source-verified.
- **Where:** observe.ts logistics block 288-299 (counts + `enablingTool: 'schedule_delivery'`); no `deliveryEnforcement` field anywhere in observation (grep).
- **Why it matters:** stage 1 asks whether the agent can see the run-level setting and buyer delivery requirement; it cannot, so it must guess whether to book a haul.
- **Exact fix:** add `deliveryEnforcementEnabled: effectiveDeliveryEnforcement(state)` and, per ranked buyer, `deliveryRequired` to the logistics observation; point it at `get_elevator_matrix`/`schedule_delivery`.
- **Positive regression:** observation reports `deliveryEnforcementEnabled: true` for a standard run and `false` for a legacy non-delivery run.
- **Negative regression:** the added field does not change any existing observation key.

Re-verified: observe.ts:288-299 still publishes only queued/paused/pending counts and `enablingTool: 'schedule_delivery'`; a grep for `deliveryEnforcement|enforceDelivery` in observe.ts finds no observation field. (source-verified)

## D32-3 - `DELIVERY_REQUIRED` rejection is not actionable (Medium)

- **Evidence class:** source-verified.
- **Where:** markets-tool-sell-spot.ts:344-355 returns `{ crop, lotId, quantity, destination, reason }` with no `enablingTool`/`nextTool`.
- **Why it matters:** the agent is refused but not told to call `schedule_delivery` then `haul_load` then `settle_elevator`. Compare the better `settle_elevator` rejection (logistics.ts:1475-1499) which supplies `enablingTool` and `nextTool`.
- **Exact fix:** add `enablingTool: 'schedule_delivery'` and `nextTool: 'haul_load'` (and optionally `settlementTool: 'settle_elevator'`) to the rejection data.
- **Positive regression:** the rejection names a tool that, when called, books the required delivery.
- **Negative regression:** the refusal still leaves state unchanged.

Re-verified: markets-tool-sell-spot.ts:343-356 still returns crop/lotId/quantity/destination/reason only; the settle_elevator comparison at logistics.ts:1475-1499 still carries `enablingTool: 'haul_load'` and `nextTool: 'activate_work_order'`. (source-verified)

## D32-4 - Enforced spot sale can settle cash without `settle_elevator` (Low)

- **Evidence class:** source-verified.
- **Where:** markets-tool-sell-spot.ts:722-744 settles via `sellSpotLot` whenever the lot is already at the elevator/destination (334-337), even with `enforceDelivery` true.
- **Why it matters:** the prompt expects `settle_elevator` to be the only settlement path when enforcement is on; an already-delivered lot bypasses it (and its inspection/ticket/replay guard).
- **Exact fix:** when `enforceDelivery` is true, route already-delivered lots to `settle_elevator` semantics (or return a `nextTool: 'settle_elevator'` notice) instead of posting cash in `sell_spot`.
- **Positive regression:** with enforcement on, an at-elevator lot returns a settlement redirect and cash posts only through `settle_elevator`.
- **Negative regression:** with enforcement off, the direct `sell_spot` settlement is unchanged.

Re-verified: delivered detection at markets-tool-sell-spot.ts:334-337 and the direct `sellSpotLot`/`sellSpot` settle at 722-744 still run regardless of `enforceDelivery`. (source-verified)

**Improved fix:** do not silently swap the pricing engine - `sell_spot` prices through `spotQuoteForLot` (markets.ts:763-848) while `settle_elevator` prices through the ticket (logistics.ts:1930-1967), so a redirect can change proceeds. Better: (a) document that an already-delivered lot may settle at the engine spot quote through `sell_spot` while `settle_elevator` is the ticket/inspection path, or (b) return a `nextTool: 'settle_elevator'` rejection that includes a ticket preview (price, shrink, dockage) and moves no cash. Regression scenario: with enforcement on, an at-elevator lot either discloses `settlementPath: 'sell_spot'` in the result or is redirected with cash unchanged; with enforcement off, the direct settlement is byte-identical to today.

## New findings (enhancement pass)

## NEW-01 - Unknown lotId skips the delivery gate and settles an undelivered lot (Medium)

- **Evidence class:** source-verified.
- **Where:** [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] markets-tool-sell-spot.ts:142-151 (a named lot that does not exist is never rejected), 290-305 (`preflightLot` is `undefined`), 334-338 (the delivered check requires `preflightLot !== undefined`), 400-412 (`lot` is `undefined`), 722-744 (`sellSpot` settles the first matching lot).
- **Why it matters:** with `enforceDelivery` true, a non-existent `lotId` makes the `DELIVERY_REQUIRED`/schedule-haul branch unreachable; the handler then sells a different, possibly undelivered lot directly. Cash posts in `sell_spot` and the lot never passes through `settle_elevator`'s inspection, ticket and replay guard.
- **Exact fix:** reject a non-empty `lotId`/`lot_id` that resolves to no inventory lot with `UNKNOWN_LOT` (plus `enablingTool: 'get_inventory'` or `sell_spot`) before any enforcement or pricing logic; or resolve one `requestedLot` variable and refuse when the caller named an id that does not exist. Never fall through to `sellSpot` after an id was supplied.
- **Positive regression:** enforced run, `sell_spot { crop: 'corn', lotId: 'does-not-exist', quantity: 10 }` returns `UNKNOWN_LOT` with cash and inventory unchanged.
- **Negative regression:** an omitted lotId still resolves a lot normally, and a valid but undelivered lot still returns `DELIVERY_REQUIRED`.
- **Cross-report:** same root cause as NEW-01 in 29-spot-sale-anti-mint-farmer (where it also breaks the reported-price/lot link); fix once in the shared handler.

## Enhancement pass summary

- D32-1: **Confirmed** (High) - standard run is `configId: 'standard'`, no elevator state, and the local gate omits the standard rule.
- D32-2: **Confirmed** (Medium) - no enforcement field in observation.
- D32-3: **Confirmed** (Medium) - `DELIVERY_REQUIRED` payload lacks `enablingTool`/`nextTool`.
- D32-4: **Confirmed** (Low), fix improved - the redirect must not silently change the pricing engine.
- NEW-01: **New** (Medium) - unknown lotId bypasses enforcement and settles a different lot.
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new.
