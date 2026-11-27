# Stage 5 — Zone-scoped cut work orders

Verdict: **Not functional** for flowers. Zone fan-out and parse helpers are live, but no flower-cut operation exists in `WORK_ORDER_OPERATIONS:16`, so no per-zone cut order can be created, qualified or activated.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower-cut operation value |
| Reachable | Fail | No work order to fan out |
| Executed | Fail | `planHarvestFanout:190` has no flower operation |
| Effective | Fail | No cut per zone |
| Observable and recoverable | Fail | No queued-zone activation path |
| Settled and durable | Fail | No per-zone cut result |
| Repeatable and economical | Fail | No four-zone cut cycle |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zone scope parsing is live | `src/farmbench/engine/zone-fanout.ts#parseZoneScope:35` | Parses zone ids for known operations | source-verified |
| Harvest fan-out is live | `src/farmbench/engine/zone-fanout.ts#planHarvestFanout:190` | Per-zone harvest plans for known crops | source-verified |
| Work-order operations are closed | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` | No flower cut | source-verified |
| Specialty mapping is closed | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` | No flower cutter mapping | source-verified |
| Legacy tool guard is live | `src/farmbench/engine/crop-zones.ts#legacyToolGuard:1032` | Guards old zone tools; no flower case | source-verified |
| Design intent requires fan-out | `lat.md/spatial-realism.md:11`, `lat.md/scheduler.md:11` | Zone work orders documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower-cut operation argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `planHarvestFanout:190` cannot build a flower cut plan.
4. **Engine mutation.** No per-zone cut order.
5. **Scheduler / Night caller.** No flower work order to dispatch.
6. **Persisted state + invariants.** No flower cut stamp.
7. **Observation / alert.** No queued flower zone cut notice.
8. **Ledger / NAV settlement.** No per-zone cut cost.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-07 (High). Fix: add `cut_flowers` to `WORK_ORDER_OPERATIONS:16`, map a qualified crew in `SPECIALTY_FOR_OPERATION:234`, extend `planHarvestFanout:190`/`parseZoneScope:35`, and refuse a zone not at bloom or past its window with an actionable activation path. See `findings-and-fixes.md`.
