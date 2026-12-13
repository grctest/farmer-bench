# Stage 7: Failure modes and recovery

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` with requested/available tons (`src/farmbench/tools/registry-work-order-lime.ts:103-112`) | Yes | Yes — input state returned | `order_input` |
| Insufficient cash | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` (`src/farmbench/engine/input-market.ts:839-848`) | Yes | Yes | Credit or smaller order |
| No kitted spreader | `LIME_SPREADER_REQUIRED` with reason and `enablingTool` `buy_machine`/`configure_machine` (`src/farmbench/tools/registry-work-order-lime.ts:133-168`) | Yes | Yes | Buy/configure |
| Agronomic window | `LIME_AGRONOMIC_WINDOW_CLOSED` at pH ≥ 7 (`:169-175`) | Yes, but the code is unregistered (L-8) | Yes | None needed |
| Bad rate/unit | `VALIDATION_ERROR` for `(0, 10]` t/ac or a non-ton product (`:41-79`) | Yes | Yes | Correct rate/product |
| Caller-forged rate | Rate is a caller input, bounded by schema and the pH ceiling; VRA lime instead derives per-zone t/ac from persisted pH (`:396-409`) | Yes | Yes | n/a |
| Duplicate / double-booked | **No reservation or idempotency guard.** Two open lime orders can each pass the available-ton check (`:103-112`) and the second completion throws `exceeded reserved inventory` (`src/farmbench/engine/crop-operations.ts:741-745`), recorded as a failed settlement by the scheduler (`src/farmbench/engine/scheduler/index.ts:2622-2628`). | Partly | Inventory is not consumed on the throw | Recreate the order |

## Trace

- Public tools: `apply_lime`, `order_input`, `get_work_orders`.
- Handler: `createLimeWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:30`).
- Persisted state/invariants: no lime-specific reservation invariant exists (contrast the fertilizer reservation invariant at `src/farmbench/engine/state/invariants.ts:940-967`).
- Observation: structured `data` on the result; open proposals in `get_work_orders`.

## Findings

- **L-8 (High):** `LIME_AGRONOMIC_WINDOW_CLOSED` is not in the registered result-code union (`src/farmbench/tools/tool-codes.ts`), so the dispatcher returns `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **L-2 (Medium):** lime orders reserve no inventory. `createLimeWorkOrder` sums every lime lot without subtracting other open lime orders (`src/farmbench/tools/registry-work-order-lime.ts:103-112`), unlike fertilizer (`src/farmbench/tools/registry-work-orders.ts:1603-1629`; `src/farmbench/engine/state/invariants.ts:940-967`). Two orders booked against the same tons pass creation, and the second settlement throws (`src/farmbench/engine/crop-operations.ts:741-745`), leaving a paid order that cannot complete.

## Stage verdict

**Partial.** Rejections are specific and non-destructive, but double-booking is unguarded.
