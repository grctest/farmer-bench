# Stage 2 — Parts — maintenance-shop farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| `manage_shop action=order` (partId, quantity) | shop tool, integer quantity, line caps | `tools/registry/shop.ts#shopToolEntries` | `engine/shop.ts#orderParts:124` debits cash, queues with lead time | arrival gating against `onHandParts:182`; year-boundary safe | `shopAlerts` exposes ETAs | source-verified |

## Complete trace

Catalog part IDs, integer quantities, lead-day arithmetic, cost, line caps and on-hand gating are state-derived in `orderParts`/`onHandParts`; duplicate orders post once. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
