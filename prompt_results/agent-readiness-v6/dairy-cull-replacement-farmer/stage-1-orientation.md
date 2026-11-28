# Stage 1 — Orientation (Fully functional)

`get_herd_status`, `get_genetics`, `get_observation` and `get_processor_queue` disclose cull candidacy, empty stalls, replacement due and slot capacity.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_herd_status`, `get_genetics`, `get_observation`, `get_processor_queue` registered |
| Observable | Pass | source-verified | `SalesCullObservation` in `observe.ts:1522-1523`; `get_genetics` replacement fields `registry-livestock-depth.ts:756-758`; `get_herd_status` replacement `foundation.ts:324` |

## Trace

Cull candidacy is projected with `cullClass`, `monthsLate`, `reason` and a read quote (`observe-views.ts:875-881`). Replacement pressure is now visible (DC-02 resolved for observability). No orientation gap found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cull observation live | source-verified | `observe.ts#SalesCullObservation`, `observe-views.ts:875-881` |
| Replacement due observable | source-verified | `registry-livestock-depth.ts:756-758`, `foundation.ts:324` |

Finding DC-02 downgraded to advisory-only. No runtime probe.
