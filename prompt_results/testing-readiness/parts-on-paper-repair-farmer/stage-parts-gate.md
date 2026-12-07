# Stage: parts on hand

Design intent: `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` says a repair job is parts-and-bay gated and completes after downtime.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `manage_shop` (`src/farmbench/tools/registry/shop.ts:27`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | `open`/`complete` actions dispatch (`:77`, `:93`). |
| Effective | Yes | `openRepairJob` requires `onHandParts >= 1` (`src/farmbench/engine/shop.ts:312-314`). |
| Observable/recoverable | Yes | `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`, `NOT_READY` codes. |
| Settled/durable | Yes | part line decremented once at open (`:332-334`). |
| Repeatable/economical | Yes | bay hours and job caps bound throughput (`:302-311`). |

## Per-stage trace

- **Tool/schema:** `manage_shop` `action` in `{due, order, open, complete, upgrade, status}` (`src/farmbench/tools/registry/shop.ts:36-130`).
- **Registration/availability:** `shopToolEntries` order 112.1.
- **Handler:** `order` calls `orderParts`; `open` calls `openRepairJob`; `complete` calls `completeRepairJob`.
- **Engine mutation:** `onHandParts` excludes in-transit parts until `arrivesDay`/`arrivesYearIndex` (`src/farmbench/engine/shop.ts:214-221`), so "parts merely ordered" cannot open a job.
- **Scheduler/Night caller:** none; shop is agent-driven.
- **Persisted state/invariants:** `ShopState` parts/jobs/bayHours; `RepairJobRecord.complete`.
- **Observation/alert:** `shopAlerts` emits due/ready/replacement alerts mapped to `manage_shop` (`:450-539`; `src/farmbench/engine/observe-alerts.ts:3309`).
- **Ledger/NAV:** parts and quote post `repairs` debit / `cash` credit (`:134-153`).
- **Source symbol:** `src/farmbench/engine/shop.ts#onHandParts`, `#openRepairJob`, `#completeRepairJob`.
- **Evidence class:** source-verified.

## Notes

`completeRepairJob` does not re-check parts because they were consumed at open; that is correct. It does not prevent two open jobs on the same machine (F-L2).
