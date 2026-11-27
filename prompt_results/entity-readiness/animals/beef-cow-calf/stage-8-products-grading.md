# Stage 8 — Products and quality grading (beef cow-calf)

Intent: beef-calf 150,000¢/head, cull-cow 140,000¢/head, grade from persisted weight/EPD/health.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Prices | source-verified | `products/livestock.json`: `beef-calf` 150000¢/head, `cull-cow` 140000¢/head. |
| Grade from state | source-verified | `processorDeliveryAcceptance:738` called from `registry-livestock-depth.ts:563` and `tools/registry/markets.ts:1294`; reads persisted weight/health/genetics. |
| Sale gate | source-verified | `livestockSaleGate:274+` blocks standstill/quarantine/withdrawal. |
| Caller override | source-verified (negative) | price aliases ignored (`markets.ts:114-116`). |

## Works / gaps
Grading and price are state-derived. EPD-driven frame contributes through genetics records; no dispatcher probe.

## Fix / regression
Expose `calfGrade`, `cowGrade`, `quoteCents` in observation. +: graded calf earns catalog price; −: withdrawn cow blocked.
