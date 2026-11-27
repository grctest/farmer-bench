# Stage 06 — Observation and alerts — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Quotes disclose catalog price/stock/ETA | source-verified | registry/markets.ts:1453+ `get_input_market` |
| Field status discloses soil state | source-verified | registry/observability.ts:435 `get_field_status` |
| Inventory lots visible in observation | source-verified | observe-views.ts:375+ storage/inventory projection |

## Trace

- `get_input_market` publishes catalog-derived quotes with live stock and delivery ETAs; `get_field_status` exposes the soil nutrients/pH/standing that the input changed. `buildObservation` projects graded lots and storage rows (observe-views.ts:381,3402).
- A hidden expiry is not disclosed from persisted lot state (F-I1); an empty inventory is visible through quotes/lots.

No runtime probe.
