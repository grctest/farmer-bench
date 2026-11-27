# Stage 1 — Orientation (partially functional)

Herd status, genetics, observation and processor queue expose age, production, condition and cull class; slot capacity is visible in the processing tool group.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status` (`tools/registry/foundation.ts:112`), `get_genetics`, `get_observation` (`tools/registry/observe.ts:301`), `get_processor_queue` |
| Reachable | Pass | source-verified | read-only entries, livestock domain where gated |
| Executed | Pass | source-verified | `SalesCullObservation` (`engine/observe.ts`), `cullQuoteForHerd` (`tools/livestock/registry-livestock.ts:2028`) |
| Effective | Pass | source-verified | cull class/value projected from `cullClassForHerd` (`livestock-cohorts.ts:1383`) |
| Observable | Partial | source-verified | no dedicated replacement-due alert tied to a live decision (see stage 6) |
| Settled/durable | Pass | source-verified | head/value persisted on herd |
| Repeatable | Pass | source-verified | pure reads |

## Trace

`get_herd_status` publishes herd head, care ages, production and condition; `cullQuoteForHerd` publishes `cullClass`, `monthsLate`, `reason` and `priceCentsPerHead` from state. `get_processor_queue` exposes delivery slots. `SalesCullObservation` projects empty-stall/cull signals into observation.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cull quote is state-derived | source-verified | `registry-livestock.ts#cullQuoteForHerd` :2028-2066 |
| Cull class helper live | source-verified | `livestock-cohorts.ts#cullClassForHerd` :1383 |

Finding: DC-02. No runtime probe.
