# Stage 7 - Bound path

Does an activated order deduct seed exactly once at the right moment?

## What works

- **Settlement moment:** seed moves only after the order holds a real machine/operator slot. The planting tool consumes inventory after `isBoundWorkOrder(result)` (`src/farmbench/tools/registry-work-order-planting.ts:1600-1625`), then posts the seed expense and marks the order settled (`:1660-1690`). The scheduler does the same only for queued orders it has just reserved+activated (`src/farmbench/engine/scheduler/index.ts:1415-1475`).
- **Exactly once, three ways:**
  1. Persisted work-order-id guard in `consumeSeedInventoryForPlantOrder` (`src/farmbench/engine/input-market.ts:1490-1510+`): a retry or second activation of the same order cannot consume again.
  2. `seedSettled: true` stamped on the effect (`registry-work-order-planting.ts:1471-1474`; scheduler `:1471-1474`), and the scheduler skips settled orders (`:1417-1421`).
  3. The tool and scheduler paths are mutually exclusive: a bound tool activation settles before the scheduler ever sees it; a queued order is settled by the scheduler on binding.
- **Ledger consistency:** when real seed lots are consumed, inventory is drawn down and the ledger debits `seed` / credits `inventory`; the legacy path credits `cash` (`registry-work-order-planting.ts:504-553`). The scheduler posts the same choice based on `seedValueCents` (`scheduler/index.ts:1450-1467`).
- **Operation is real, not notice-only:** the bound order is persisted active with machine/operator bindings (`registry-work-order-activation.ts:1093-1150`) and progresses through `advanceWorkOrder` in later ticks.

## What is broken or missing

- **`FB-04-04` (Low): seed spent at binding is not reversed when the order is cancelled before any work.** `cancel_work_order` calls `cancelWorkOrder` (`src/farmbench/tools/registry/scheduler.ts:486-532`), which releases bindings but leaves the seed expense and the consumed lot gone; `reverseWorkOrderCosts` covers fuel/wear only (`src/farmbench/engine/scheduler/index.ts:2042+`). The same holds for the stale-pause auto-cancel (`:2285-2350`). The documented guarantee (seed not spent before a slot) still holds - the slot existed - but the seed is stranded with no crop, which the persona would flag economically.
- The settled cost is not written back to the order (`stage 4`), so the bound order's `seedExpenseCents` can disagree with the ledger.

## How to fix

- On cancellation of a plant order with `seedSettled` and no field effect yet, restore the consumed seed lot(s) and reverse the seed ledger entry (or explicitly document sunk seed as intended and surface it in the cancel response).
- Stamp the settled seed value on the order.

## Evidence

- `src/farmbench/tools/registry-work-order-planting.ts:106-110,1471-1474,1600-1690`; `src/farmbench/engine/scheduler/index.ts:1415-1475,2042+ ,2285-2350`; `src/farmbench/engine/input-market.ts:1490-1530`; `src/farmbench/tools/registry/scheduler.ts:486-532`; `src/farmbench/tools/registry-work-order-activation.ts:1093-1150`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
