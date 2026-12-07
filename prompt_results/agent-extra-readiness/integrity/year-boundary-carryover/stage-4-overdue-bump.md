# Stage 4: Overdue bump

Let an order go overdue and confirm the priority bump stops at `OVERDUE_BUMP_CAP`.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | priority visible in work-order views |
| Reachable | Yes | any dated order past due |
| Executed | source-verified (no probe) | |
| Effective | Yes | +1 priority per Night while under the cap |
| Observable | Yes | `OVERDUE_ORDER` notice per Night |
| Settled/durable | Yes | `overdueBumps` and `priority` on the order |
| Repeatable | Yes | cap is persistent |

## Trace

- `isOverdue` uses `absoluteDueDay` and the clock year (`work-orders.ts:1534-...`; `carry-over.ts:518-533`).
- Night pass: `overdueCancelDue` first, else `bumps = carried.overdueBumps ?? 0; if (bumps < OVERDUE_BUMP_CAP) { priority + 1; overdueBumps: bumps + 1 }` (`scheduler/index.ts:2204-2243`).
- `dueYearIndex` is anchored on the first overdue Night (`2182-2193`).

## What works

The bump counter is persisted on the order and checked against the cap, so the priority cannot run away across the boundary. This stage is fully functional.

## What is broken or missing

The bump notice is emitted every Night after the cap (message says budget spent), and the auto-cancel comparator differs from the pause comparator (F-08-5). The unanchored due-date default can mis-age an order created in a later year (F-08-4).

## Fix

Anchor the due year at creation; unify the boundary comparator.
