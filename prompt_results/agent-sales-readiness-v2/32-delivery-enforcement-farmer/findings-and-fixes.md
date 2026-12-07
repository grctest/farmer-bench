# Findings and fixes - 32

Severity counts: **Critical 0, High 1, Medium 2, Low 1.**

Summary: the delivery-required gate is real but is bypassed in the default standard run by a duplicate local helper; the setting is not observable, and the rejection is not actionable.

## D32-1 - Default standard run silently settles direct, bypassing the delivery mandate (High)

- **Evidence class:** source-verified (source-derived conclusion; not runtime-probed).
- **Where:** `sellSpotToolEntries` [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] `hasDeliveryInfrastructure` 83-97 and gate 284-289; `deliveryEnforcementEnabled` [[src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled]] 253-284 (line 262 returns true for `standard`); standard scenario [[src/farmbench/engine/scenario.ts]] line 764 (`configId: 'standard'`) with no elevator/`marketSalePaths` (796-811).
- **Why it matters:** the run-level rule says delivery is mandatory, but `sell_spot` has its own copy of the gate that does not recognize `configId === 'standard'`, so `enforceDelivery` is false and cash posts at the offer with no booking or haul. The agent is never told delivery was required. This is the exact "run-level seam" the lens targets.
- **Exact fix:** delete `hasDeliveryInfrastructure` and set `const enforceDelivery = effectiveDeliveryEnforcement(state, input['enforceDelivery']);` (logistics.ts:280-286) at markets-tool-sell-spot.ts:284-289. If the local helper must stay, add `if (state.configId === 'standard') return true;` to it and keep it in sync with `deliveryEnforcementEnabled`.
- **Positive regression:** in a default seed-42 standard run, `sell_spot` on an undelivered lot returns `DELIVERY_REQUIRED` (or schedules a haul) and cash is unchanged until `settle_elevator`.
- **Negative regression:** a run with no delivery infrastructure and a non-standard config, where `deliveryEnforcementEnabled` is false, still settles direct.

## D32-2 - Delivery enforcement is not exposed in observation (Medium)

- **Evidence class:** source-verified.
- **Where:** observe.ts logistics block 288-299 (counts + `enablingTool: 'schedule_delivery'`); no `deliveryEnforcement` field anywhere in observation (grep).
- **Why it matters:** stage 1 asks whether the agent can see the run-level setting and buyer delivery requirement; it cannot, so it must guess whether to book a haul.
- **Exact fix:** add `deliveryEnforcementEnabled: effectiveDeliveryEnforcement(state)` and, per ranked buyer, `deliveryRequired` to the logistics observation; point it at `get_elevator_matrix`/`schedule_delivery`.
- **Positive regression:** observation reports `deliveryEnforcementEnabled: true` for a standard run and `false` for a legacy non-delivery run.
- **Negative regression:** the added field does not change any existing observation key.

## D32-3 - `DELIVERY_REQUIRED` rejection is not actionable (Medium)

- **Evidence class:** source-verified.
- **Where:** markets-tool-sell-spot.ts:344-355 returns `{ crop, lotId, quantity, destination, reason }` with no `enablingTool`/`nextTool`.
- **Why it matters:** the agent is refused but not told to call `schedule_delivery` then `haul_load` then `settle_elevator`. Compare the better `settle_elevator` rejection (logistics.ts:1475-1499) which supplies `enablingTool` and `nextTool`.
- **Exact fix:** add `enablingTool: 'schedule_delivery'` and `nextTool: 'haul_load'` (and optionally `settlementTool: 'settle_elevator'`) to the rejection data.
- **Positive regression:** the rejection names a tool that, when called, books the required delivery.
- **Negative regression:** the refusal still leaves state unchanged.

## D32-4 - Enforced spot sale can settle cash without `settle_elevator` (Low)

- **Evidence class:** source-verified.
- **Where:** markets-tool-sell-spot.ts:722-744 settles via `sellSpotLot` whenever the lot is already at the elevator/destination (334-337), even with `enforceDelivery` true.
- **Why it matters:** the prompt expects `settle_elevator` to be the only settlement path when enforcement is on; an already-delivered lot bypasses it (and its inspection/ticket/replay guard).
- **Exact fix:** when `enforceDelivery` is true, route already-delivered lots to `settle_elevator` semantics (or return a `nextTool: 'settle_elevator'` notice) instead of posting cash in `sell_spot`.
- **Positive regression:** with enforcement on, an at-elevator lot returns a settlement redirect and cash posts only through `settle_elevator`.
- **Negative regression:** with enforcement off, the direct `sell_spot` settlement is unchanged.
