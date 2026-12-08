# Stage 9 - Interaction with storage/handling

## Stage question

Does the second truck relieve harvest bottlenecks: does `storageCapacityAvailable` gate an over-full bin, can two trucks deliver into available capacity without double-counting, do wet-holding/safe-moisture apply on arrival, can the 500 bu/h dryer cap the benefit, and is `hire_contractor` a fallback when both are down?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Storage/dryer/contractor tools. |
| Reachable | Pass | source-verified | Opening bin/dryer. |
| Executed | Pass | source-verified | Each haul settles its own receipt lot. |
| Effective | Partial | source-verified | Capacity and moisture gates apply per lot; contractor haul moves no grain. |
| Observable & recoverable | Pass | source-verified | `TANK_CAPACITY`; dryer notices. |
| Settled & durable | Pass | source-verified | Persisted lot quality. |
| Repeatable & economical | **Unproven** | source-verified wiring | Dryer/queue cap. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Bin capacity | `src/farmbench/engine/storage-logistics.ts:754` | source-verified | Wired |
| Deterministic receipt id | `src/farmbench/engine/crop-haul.ts:470` (`haulReceiptLotId`) | source-verified | Wired |
| Safe moisture | `src/farmbench/engine/drying.ts:93` | source-verified | Wired |
| Wet holding | `storage-logistics.ts:788` | source-verified | Wired |
| Dryer capacity | `drying.ts` + `registry/storage.ts` | source-verified | Wired |
| Contractor fallback | `src/farmbench/tools/registry/machinery/hire-contractor.ts:60-64,786-829,1085-1097,1166-1174` | source-verified | Recorded-only for hauling/trucking (corrected: the original cited `equipment-acquisition.ts:115`, a pure rate helper) |

## Full trace

- Public tool: `haul_load`, `store_grain`, `dry_grain`.
- Engine mutation: each order's receipt lot is distinct (`L-<order>`), so two trucks cannot double-count the same lot.
- Scheduler/Night: wet-holding/spoilage advance.
- Observation: storage status.

## Source-verified specifics

- Two trucks deliver two distinct receipt lots, so capacity is consumed correctly.
- The dryer is a fixed-capacity bottleneck; a second truck cannot raise its throughput.

## Gaps

- **S2-F01 (Medium)**: the dryer and elevator queue cap the second truck's economic benefit; unproven without a run.
- **NEW-02 (Medium, enhancement pass)**: `hire_contractor` for `hauling`/`trucking` validates `lotId`/`bushels`, posts the contractor expense and a completed order, and echoes `hauledLotId`/`hauledBushels`/`dest`, but never calls `applyHaulWorkOrder`; the lot is unchanged. When both owned trucks are down the advertised fallback moves no bushels. The tool description discloses recorded-only and names `haul_load`, but the echoed fields read as a completed haul.
- `loadGrainHandlingCatalog` resolves crop profiles, not receiving assets.
