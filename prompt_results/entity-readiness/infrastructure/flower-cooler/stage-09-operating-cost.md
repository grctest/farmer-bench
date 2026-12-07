# Stage 9 - Operating cost and labour

**Verdict: Fully functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Cost function | `flowerCoolerOperatingCostCents` derives energy/handling from persisted setpoints - `infrastructure-assets.ts:622-652` (source-verified) |
| Night caller | `postFlowerCoolerOperatingCost(next, clock)` on `night` - `src/farmbench/engine/market-system.ts:436-438` (source-verified) |
| Ledger post | Debit `utilities` + `storage`, credit `cash`, one `onceKey` per structure/day - `infrastructure-assets.ts:661-705` (source-verified) |
| Idempotency | `flowerCoolerOperatingOnceKey` checked against postings - `infrastructure-assets.ts:654-670` (source-verified) |
| Caller cannot zero cost | No caller-supplied cost; setpoints come from structure - `infrastructure-assets.ts:627-646` (source-verified) |
| Net margin | Ledger postings feed scoring; no separate bypass (source-verified by construction) |

## Trace

Night -> `postFlowerCoolerOperatingCost` -> reads each `flowerCoolerStructures` ->
posts ~1,485c energy + 225c handling per day at the default setpoints. Cost recurs
daily while the structure exists, even when empty (load is not an input to the cost).
