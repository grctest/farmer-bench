# Stage 6: Operation, capacity, buffers and refuel

Verdict: **Partial**, with finding **LIME-WIDTH-CAPACITY** (the order is planned at 6 m, not the published 12.2 m).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `apply_lime` (registry entry backed by `createLimeWorkOrder`) and `start_work_order` `operation: "fertilize"`; `refuel`/`refuel_machine` (`machinery-logistics.ts`). |
| Schema | Lime args: `fieldId`, `productId`, `tonsPerAcre` (0 < rate ≤ 10), `spreaderId`, `incorporationPlanned`, optional zones (`registry-work-order-lime.ts:44-110`). |
| Handler | `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (`registry-work-order-lime.ts:32`). |
| Capacity plan | `createOperationWorkOrder(state, 'fertilize', {...input, acres}, {kind:'lime_soil', ...})` is called **without** an equipment catalog (`registry-work-order-lime.ts:180-189`), so `implementRow` is undefined and the plan uses the legacy 6 m width / 6 kph / 0.8 efficiency defaults (`registry-work-orders.ts:869-995`). |
| Advertised width | The same handler returns `workingWidthM: catalogMachine?.working_width_m` = 12.2 (`registry-work-order-lime.ts:251`) although the order geometry never used it. |
| Activation | `registry-work-order-activation.ts:984` derives session hours from `order.acres / order.areaRateAcH`; the rate is never recomputed from the catalog width. |
| Hopper | `LIME_HOPPER_CAPACITY_KG` 400 (`registry-work-order-lime.ts:22`) is used only to compute `hopperLoads = ceil(tons×1000/400)`; no per-pass tonnage check consumes it (`hopperLoads` appears only in order metadata and invariant shape checks). |
| Inventory debit | `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`crop-operations.ts:691-790`) consumes lime lots at completion and posts `fertilizer`/`inventory`; booking refuses `requestedTons > availableTons` (`registry-work-order-lime.ts:106-116`). |
| Diesel | `DIESEL_PRICE_CENTS_PER_L` 120 + `FUEL_DELIVERY_FEE_CENTS_PER_L` 15; bulk 5% at 1000 L / 2% at 500 L; 5 L reserve (`FUEL_TANK_RESERVE_L`) enforced at activation and by `fuelBurnAgainstReserve`. |
| Partial field | Zone-scoped lime sets `acres` from `acresForZoneCreate`; order progress is acreage-exact (`advanceWorkOrder`). |
| Persisted state | Order `acres`, `areaRateAcH`, `distanceKm`, `effectData.tonsPerAcre/hopperLoads/incorporationPlanned`; field pH and lime stamp. |
| Observation | Lime booking result (rate, acres, hopper loads, width, expected pH delta, warnings). |
| Ledger / NAV | Lime book value moves inventory → fertilizer expense; diesel posts fuel/inventory. |
| Evidence class | source-verified. |

## Assessment

The pass is priced and consumed: lime is debited from inventory and pH moves on completion. Diesel follows the published price/reserve rules. But the spreader's capacity is not its catalog capacity. With no catalog passed and no `spreaderId` in the implement-id list, a 40-acre field is planned as if the implement were 6 m wide at 6 kph, roughly doubling passes, distance and hours versus 12.2 m. The tool then reports the 12.2 m width, so the same response advertises a width it did not price. This also makes `FUEL_RESERVE_INSUFFICIENT` and crew-hour checks stricter than the real machine.

The 400 kg hopper is a display count, not a buffer: requested tonnes are not capped per pass and there is no mid-pass refill/pause; the whole order consumes its tonnage in one completion.

## Gaps

- **LIME-WIDTH-CAPACITY**: pass `context?.catalog?.equipment` and resolve the bound spreader as the capacity implement in `createLimeWorkOrder`.
- **LIME-HOPPER-CAP**: enforce the 400 kg hopper as a per-pass cap or remove the claim that it is one.
- Low: lime lots are fractional tonnes (`unit: 't'`, 1e-9 tolerance), not integer quantities as the brief says.
