# Stage 10 — Byproducts and manure (feedlot)

Intent: 20 kg/head/day manure via tick, confinement vs open-lot handling, setback/capacity at land application.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 20 kg/head/day | source-verified | `animals.json feedlot=20`; `calibrated-livestock.ts:56` = 20. |
| Facility handling | source-verified | `manure-management.ts:364-374` derives AU/CFO from facility; `buyLivestock:1602-1610` enforces capacity; `tools/registry/housing.ts:170,218` exposes it. |
| Distinct from bedding | source-verified | bedding is care-ledger; manure is quantity flow. |
| Cross-phase persistence | not re-probed | no dispatcher run. |

## Fix / regression
Tick assertion of `head × 20` kg/day, facility-change updates handling, land application respects setback/capacity.
