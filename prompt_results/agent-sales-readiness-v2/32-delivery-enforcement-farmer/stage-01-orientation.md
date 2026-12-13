# Stage 1 - Orientation

**Question:** does observation expose the run-level enforcement setting and whether the buyer requires delivery?

**Answer:** no. The setting is only echoed in tool results after an action; observation exposes receiving hours but not the enforcement flag or a per-buyer delivery requirement.

## What works (source-verified)

- Observation exposes the elevator receiving slots (morning/afternoon), handling, freight and queue rates when the competitor arena has slots (`src/farmbench/engine/observe-views.ts:1497-1532`) and the sales slice exposes lots with quotes and dockage previews (`:855-951`).
- `get_elevator_slots` reports the shared slot capacity (`src/farmbench/tools/registry/foundation.ts:220-229`, `:994-1013`), and `get_elevator_matrix` ranks buyers and shows receiving capacity (`src/farmbench/tools/registry/logistics.ts:798-946`).
- The result data of `haul_load` and `settle_elevator` echoes `deliveryEnforcementEnabled` (`logistics.ts:1274-1277`, `:2057-2060`), and a settled `sell_spot` reports it too (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:945`).
- A `settle_elevator` opportunity with `enablingTool: 'haul_load'` appears when a lot is at the elevator (`src/farmbench/engine/profit-opportunities.ts:329-337`).

## What is broken or missing for an agent

### M32-04 - The enforcement setting is not observable before acting

No observation slice, no `get_` tool and no matrix field reports `deliveryEnforcementEnabled`, `hasDeliveryInfrastructure` or "this buyer requires delivery". A grep of `observe*.ts` and `observe-views*.ts` finds no delivery-enforcement reference. The agent learns the setting only from the result of a sale/haul/settle call, after committing.

**Why it matters:** the persona is supposed to "record whether cash required a completed booking and haul" before choosing a sale route. Without a readout the agent cannot tell a delivery-required run from a direct run, and cannot discover the `scheduleHaul`-ignored case without a failed or unexpected sale.

**Fix:** add a `delivery` readout to the sales or elevator observation slice (enforced true/false, source: standard config / elevator state / explicit flag, receiving slots, and whether the selected buyer requires delivery), and expose it through `get_elevator_matrix` or a `get_delivery_status` read tool.

## Evidence

- Source symbols: `buildSalesObservationSlices`, `elevatorSlotReport`, `deliveryEnforcementEnabled`.
- Live-caller chain: observation tail (`observe-views.ts:4680`) -> sales/elevator slices (`:855-951`, `:1497-1532`); tool echo (`logistics.ts:1274`, `:2057`; `markets-tool-sell-spot.ts:945`).
- No dispatcher probe was run.
