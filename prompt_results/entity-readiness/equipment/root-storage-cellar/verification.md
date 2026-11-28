# Verification — `ROOT-STORAGE-n` / `ROOT-STORE-n` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Build/load tools and unique ID | `operations.ts#build_root_storage:489`; `registry.ts:171`; `storage-logistics.ts#nextRootStructureId:138-144` | source-verified | PASS (RC-01 domain) |
| cwt/t/short_ton conversions integer-safe | `storage-logistics.ts#rootQuantityCwt:79`, `#rootOccupancyCwt:190`, `#storageOverflowBu:546` | source-verified | PASS |
| Capacity/overflow live callers | `registry/storage.ts:166-167,349-354,372,2010-2092` | source-verified | PASS |
| Cure/hold storability and loss | `crop-quality.ts#potatoCureOutcome:213`, `#rootHoldingWindowStatus:353`, `:153-164`; `configure_root_store` at `storage.ts:2260+` | source-verified | PASS (RC-03) |
| Failed-structure spoilage scope | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:691`, `#failedStorageSpoilageFactor:700` (grain_bin/silo only) | source-verified | FAIL (RC-04) |
| Storm/flood/frost | `infrastructure-assets.ts:751,1070`; `drying.ts:91,642`; weather inputs | source-verified | PASS |
| Grade decay / cull-to-feed | `crop-quality.ts:1005,1863`; `assertStateInvariants` | source-verified | PASS |
| Repair / storage tools exposed | `machinery-repair.ts:41,561`; `registry/storage.ts:1502`; `registry.ts:168` | source-verified | PASS (RC-02 alias) |
| Resale / auction | `machinery.ts:400,477,1560` | source-verified | PASS (book/cash note) |
| Invariants / ledger / scoring / observation | `tick.ts:80,103`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified | PASS |

## Evidence classes
- **source-verified** — current `src/` during this audit.
- **committed-artifact** — catalog/grain-handling JSON values, dated only.
- **historical** — prior finding IDs only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no root-storage profitability claim; no runtime second-year cure/storability memory measurement; no reference/seed inference.

## Now-fixed items (verified against current source)
1. **Root weight helpers live** — `rootQuantityCwt`/`rootOccupancyCwt`/`storageOverflowBu` with callers in `registry/storage.ts` and `observe-views.ts`.
2. **Storm/flood protection reachable** — `infrastructure-assets.ts:751,1070` via `registry/infrastructure.ts:802`.
3. **`repairStructureToolEntries` present** — `machinery-repair.ts:561` (doc-alias nuance remains).

## Stale claims removed from active findings
"Absent root helpers" resolved. New current gaps recorded as RC-01, RC-03, RC-04, RC-02.
