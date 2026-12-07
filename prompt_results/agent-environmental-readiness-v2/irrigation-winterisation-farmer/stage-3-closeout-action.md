# Stage 3 — Close-out action

Can the agent actually winterise and mutate the system state, specifically through `servicePivot`?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `winterise_irrigation` tool (`src/farmbench/tools/registry/field-work.ts:475-481`) and `manage_water_ops` winterise action (`water-operations.ts:238`) exist; `servicePivot` is a different action |
| Reachable | Yes | both are registered tools |
| Executed | Yes for winterise; No for servicePivot-as-closeout | `servicePivot` only writes `pivotUniformityPct` (`src/farmbench/engine/water-operations.ts:600-634`) |
| Effective | Partial | winterise work order stamps `winterisedYearIndex/Day` on completion (`water-rights.ts:1139-1160`); `servicePivot` does not |
| Observable | Yes | `get_winterisation_status` |
| Settled/durable | Yes | stamp persisted on field |
| Repeatable/economical | Yes | 6,000 c close-out vs 6,000 c pivot service |

## Trace

- `servicePivot`: checks cash, reads `pivotUniformityPct`, pays `PIVOT_SERVICE_COST_CENTS` (6,000),
  and raises uniformity by `PIVOT_SERVICE_GAIN` (8) (`water-operations.ts:600-634`, constants at
  `:59`, `:70`). It never touches `winterisedYearIndex` or `winterisedDay`.
- Real close-out: `createWinteriseIrrigationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2277`)
  rejects dryland with `NO_IRRIGATION_SYSTEM`, charges `WINTERISATION_COST_CENTS` (6,000), and the
  completion path `applyWinteriseCompletion` stamps the field (`water-rights.ts:1139-1160`);
  `crop-completion.ts:1697-1699` routes it.
- `manage_water_ops` action `winterise` forwards to the same creator (`water-operations.ts:238-246`).

## What works

Winterisation is exposed, priced, and durably stamps the field, which stands the Night burst check down.

## What is broken or missing

`servicePivot` is not a winterisation action. The lens names it as the close-out action, but servicing
the pivot spends the same 6,000 cents and leaves the field exposed. An agent optimizing "service before
the freeze" wastes the money and still bursts. See F-50-M1.

## Fix

Either make the `servicePivot` action refuse / point to winterisation when the deadline is near, or
route the `pivot` action through `createWinteriseIrrigationWorkOrder` once `winterisationStatus.overdue`
or `daysUntil` is small, and rename the pivot-only action. At minimum, the tool description should
state that pivot service does not winterise.

## Source symbols

`src/farmbench/engine/water-operations.ts#servicePivot`,
`src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`,
`src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`. Evidence class: source-verified.
