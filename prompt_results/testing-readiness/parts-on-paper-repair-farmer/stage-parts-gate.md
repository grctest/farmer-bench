# Stage: parts on hand

Design intent: `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` says a repair job is parts-and-bay gated, `onHandParts` excludes arrivals still in transit, and completion applies the real repair after downtime.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_shop` (`src/farmbench/tools/registry/shop.ts:27`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | `open` and `complete` actions dispatch (`:77`, `:93`). |
| Effective | Yes | `openRepairJob` requires `onHandParts(state, partId) >= 1` (`src/farmbench/engine/shop.ts:312-314`). |
| Observable/recoverable | Yes | `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`, `NOT_READY` codes. |
| Settled/durable | Yes | part line decremented once at open (`:332-334`). |
| Repeatable/economical | Yes | bay hours and job caps bound throughput (`:302-311`), but see F-L2/F-L3. |

## Per-stage trace

- **Tool/schema:** `manage_shop` `action` in `{due, order, open, complete, upgrade, status}` (`src/farmbench/tools/registry/shop.ts:36-130`).
- **Handler:** `order` calls `orderParts`; `open` rejects an unknown part (`UNKNOWN_PRODUCT`) and calls `openRepairJob`; `complete` calls `completeRepairJob` (`:59-101`).
- **Engine gate:** `onHandParts` returns 0 while `arrivesDay`/`arrivesYearIndex` is in the future (`src/farmbench/engine/shop.ts:214-221`), so "parts merely ordered" cannot open a job.
- **Mutation:** the job records quote, labour hours, condition gain and ready date; the part is consumed; the machine becomes `outOfService` with `readyTick` (`:343-380`).
- **Completion:** `completeRepairJob` refuses `NOT_FOUND`, `ALREADY_CONTAINED`, and `NOT_READY` before the ready ordinal, then applies `repairMachine` and clears `outOfService` (`:407-447`).
- **Scheduler/Night caller:** none; the shop is agent-driven.
- **Persisted state/invariants:** `ShopState` parts/jobs/bayHours; `RepairJobRecord.complete`.
- **Observation/alert:** `shopAlerts` emits due/ready/replacement alerts (`:450-539`).
- **Ledger/NAV:** parts and quote post a `repairs` debit / `cash` credit via `pay` at open (`:134-153`, `:370`); completion posts no cash (`:445`).
- **Source symbol:** `src/farmbench/engine/shop.ts#onHandParts`, `#openRepairJob`, `#completeRepairJob`.
- **Evidence class:** source-verified.

## Notes

`completeRepairJob` does not re-check parts because they were consumed at open; that is correct. The open path does not reject a second job for the same machine (F-L2), and at condition 100 it still consumes a part and a bay slot for a zero-gain job (F-L3). The `partsStatus: partsInStock ? ... : 'ordered'` branch is unreachable because the parts gate already passed (F-L4).
