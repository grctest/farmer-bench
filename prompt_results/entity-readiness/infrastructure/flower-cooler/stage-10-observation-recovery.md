# Stage 10 — Observation and recovery


**Verdict: Partial (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Lot detail exposes holding setpoints/grade | source-verified | storage.ts:1118-1129 (`holdingTempC/RhPct`, `flowerGrade`) |
| `get_storage_status` tool exists | source-verified | tools/registry/storage.ts |
| No load/nights-held/spoilage-risk/condition for a cooler | source-verified | observe-views.ts:1505-1604 |

## Trace

The `hold_flowers` response and storage status disclose temperature/RH and grade for the held lot, so the agent is not blind to the holding conditions. But there is no cooler entity whose load, condition or failure can be observed, no over-capacity/failed/warm-entry rejection code (no such gate), and no recovery path for a cooler failure. **F-C3/F-C5**.
