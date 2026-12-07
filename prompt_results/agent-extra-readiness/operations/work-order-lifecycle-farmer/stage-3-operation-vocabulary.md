# Stage 3: Operation vocabulary

Is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Public barrels |
| Reachable | Yes | Tool registry + invariants |
| Executed | Yes | Validated on create/activate |
| Effective | Yes | Unknown operation rejected |
| Observable | Yes | Order operation in views |
| Settled | Yes | Persisted |
| Repeatable | Yes | Frozen tuple |

## Trace

- Definition: `WORK_ORDER_OPERATIONS` (till, plant, fertilize, spray, weed, terminate_cover,
  irrigate_run, harvest, unload_grain, roll, mulch, stone_pick, bale_straw, haul,
  transport_machine, construct, custom_hire, winterise_irrigation, verify_field, mow_forage,
  rake_forage, bale_forage, cut_flowers, milking, store_grain, draw_grain)
  (`src/farmbench/engine/scheduler/work-orders.ts:70-100`).
- Tool-side acceptance: `registry-work-orders.ts:475` rejects operations outside the tuple.
- Invariant: `invariants.ts:832` rejects persisted orders with unknown operations.
- Coverage view: `observe-views.ts:3113` filters qualified operations from the same tuple.
- Source symbol: `WORK_ORDER_OPERATIONS` (`work-orders.ts:70`).
- Evidence class: source-verified.

## Verdict

Functional. One tuple is shared by tools, invariants and views.
