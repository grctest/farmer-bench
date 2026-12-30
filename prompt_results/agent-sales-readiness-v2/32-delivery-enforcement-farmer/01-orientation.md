# 01 — Orientation

## Question

Does the public observation expose the run-level delivery enforcement setting and whether the buyer requires delivery before a sale is attempted?

## Answer — **No** (agent-facing observation)

`get_observation` returns `buildObservation(state)` (`src/farmbench/engine/observe.ts#buildObservation`), whose `sales` slice is produced by `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`. That slice exposes:

- `sales.saleableLots[*]` — grade, moisture, quote, `enablingTool: 'sell_spot'`
- `sales.gradeDiscountLadder`
- `sales.assetSales`
- `sales.elevator` — shared slots, capacity, `deliverySlots`, `enablingTool: 'get_elevator_slots'`

It does **not** expose `deliveryEnforcementEnabled`, nor a per-buyer "requires delivery" flag, nor `haul_load` as the enabling step for an enforced spot sale. The only exposure is in the game/UI observation (`src/_elysia/app/src/sessions/observation.ts:1645`), which a tool-calling agent never receives.

## Runtime probe (`runtime-probed`)

`run/probe-default.ts` → `run/probe-default.out.json`:

```json
"observationEnforcementGrep": null,
"observationSalesKeys": ["saleableLots","gradeDiscountLadder","assetSales","elevator"]
```

No field in the `get_observation` payload matched `enforc|deliveryRequired|delivery_enforcement`.

## Consequence for an agent

The agent sees a quoted lot and `sell_spot` as its `enablingTool`. It does not see that the run enforces physical delivery, that the sale will be refused with `DELIVERY_REQUIRED`, or that `schedule_delivery` + `haul_load` are the enabling chain. The refusal names `haul_load`, so the loop is recoverable, but only after a failed call.

## Fix

Surface the engine authority on the agent read path, not only the UI:

- In `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, add `deliveryEnforcementEnabled: deliveryEnforcementEnabled(state)` (and, when true, a `haulEnablingTool: 'haul_load'` note).
- On an enforced run, set each saleable lot's `enablingTool` to `'haul_load'` (or add `requiresDelivery: true`) when the lot is not at the elevator.
- Consider a `deliveryPolicy` object on the top-level observation so it is not pruned by the sales character budget.

