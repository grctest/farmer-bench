# Stage 5: Operation, capacity, buffers and refuel

Verdict: **Partial**. Acres and chemical volume follow the published rate, but
the sprayer has no chemical/water tank buffer, so there is no "short tank queues
with a refill step" mechanic; the chemical *inventory* is the only buffer.

Trace: `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:987-997`) → `areaRateAcH` 7 →
`advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1144-1210`) →
chemical consumption `applySprayWorkOrderCore`
(`src/farmbench/engine/crop-operations.ts:851-980`) → tractor fuel
(`workOrderFuelBurnL` `src/farmbench/engine/machinery-system.ts:892`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 18.3 m and 7 ac/h govern acres | row `working_width_m:18.3`, `acres_per_hour:7`; override `registry-work-orders.ts:987-997`; progress `scheduler/work-orders.ts:1170, 1186` | Hours × 7 acres | source-verified |
| Chemical volume consumed | `crop-operations.ts:884-925` | `round(appliedRate × acres)` L leaves inventory; ledger posts crop_protection/inventory | source-verified |
| Chemical shortfall queues with an actionable step | `registry-work-orders.ts:1985-2005` | `QUEUED`, `INSUFFICIENT_INVENTORY`, `enablingTool:'order_input'` | source-verified |
| Water tank buffer debited | searched `waterVolumeLPerAc` consumers | Only validated and carried on the order (`application-constraints.ts:1252-1292`); no water inventory or tank debit | source-verified (absence) |
| Refill action for a short tank | `manage_sprayer` actions `src/farmbench/tools/registry/sprayer-hygiene.ts:69-277` | Actions are register/clean/rinsate/notify/inventory/residue_test/status; no refill | source-verified (absence) |
| Travel 8 kph and attach time charged | `FALLBACK_TRAVEL_SPEED_KMH` `machinery.ts:835`; `SWITCH_TRAVEL_KMH` `machinery.ts:819`; `ATTACH_SWITCH_HOURS` `machinery.ts:814` | Sprayer has no `working_speed_kph`, so 8 kph; 0.5 h switch | source-verified |
| No phantom sprayer fuel | row `fuel_capacity_l:null`; `fuelCapacityFor` `machinery-system.ts:860-866`; `workOrderFuelBurnL` `892-942` | Implement has no onboard tank; tractor burns | source-verified |

## Findings

- **WATER-BUFFER-MISSING** (Medium): the 20–400 L/ac carrier water is a label/setup
  input only. There is no tank capacity, no water debit and no refill action, so
  the advertised buffer/refill loop does not exist. Fix: model a sprayer tank
  capacity and a `manage_sprayer refill` step that queues the order when empty,
  or document that water is an unpriced carrier. Positive regression: a rate ×
  acres above tank capacity queues with `refill` named. Negative: a refill cannot
  exceed tank capacity.
