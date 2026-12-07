# Stage 1 — Bin truth

`binMixingDecision` derives the spread from the resident lots and the incoming
lot, not from a caller-supplied moisture.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `binMixingDecision(newMoisture, residentMoistures, limit, classes...)` | source-verified `src/farmbench/engine/storage-logistics.ts:1158-1201` |
| Caller | `store_grain` / `manage_storage` handler | source-verified `src/farmbench/tools/registry/storage.ts:2087-2097` |
| Incoming moisture | `lot.moisturePct` (persisted lot) | source-verified `storage.ts:2094-2097` |
| Resident moisture | `state.inventory.filter(...storageStructureId === structureId).map(moisturePct)` | source-verified `storage.ts:2087-2093` |
| Spread limit | `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2` | source-verified `storage-logistics.ts:1143` |
| Refusal | `BIN_MOISTURE_SPREAD` with spread and resident list | source-verified `storage.ts:2098-2110` |
| Spoilage share | `binMixingSpoilageShare(spread)` (0 at ≤2 pts, ≤0.25) | source-verified `storage-logistics.ts:1207-1213` |
| Settlement grade step | `binGradeAfterMixing(grade, moistureSpreadPts)` | source-verified `src/farmbench/engine/elevator.ts:855-865`, used `src/farmbench/tools/registry/logistics.ts:1694` |

## Trace

At storage time the handler collects resident moistures from persisted
inventory in the target structure (`storage.ts:2087-2093`) and passes the
incoming lot's persisted moisture (`:2095`). `binMixingDecision` returns the
bounded spread or a handling-class mismatch (`storage-logistics.ts:1165-1200`).
The same spread then drives a grade step at settlement
(`binGradeAfterMixing`, `elevator.ts:855-865`).

## Gates

- Exposed: **pass** (storage tools provider-visible).
- Reachable: **pass** (needs a structure and a lot).
- Executed: **pass** (real state write at `storage.ts:2167-2178`).
- Effective: **pass** (no caller moisture; values are persisted lot facts).
- Observable: **pass** (`spreadPct`, `residentMoistures`, `reason` in the refusal).
