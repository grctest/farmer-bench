# Stage 9 - Interaction with storage/handling

## Stage question

Does the truck link field, bin and elevator; does `storageCapacityAvailable` gate an over-full bin; do wet holding and `safeStorageMoisture` apply on arrival; does a 500 bu/h dryer at 0.02 gal/bu/point with heat damage only above 60 C reach persisted lot quality; does a bin/silo failure add 0.25 spoilage; and is `hire_contractor` hauling a genuine fallback with no grain from a haul that never ran?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `haul_load`, `store_grain`, dryer and contractor tools. |
| Reachable | Pass | source-verified | Opening bin and dryer path. |
| Executed | Pass | source-verified | Haul settles; storage/dryer mutate lots. |
| Effective | Pass | source-verified | Moisture, spoilage and quality persist. |
| Observable & recoverable | Pass | source-verified | `TANK_CAPACITY`, dryer notices. |
| Settled & durable | Pass | source-verified | Persisted lot quality. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic receipt id. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Bin capacity | `src/farmbench/engine/storage-logistics.ts:754`; `registry/storage.ts:922` | source-verified | Wired |
| Safe moisture | `src/farmbench/engine/drying.ts:93`; `registry/storage.ts:1740` | source-verified | Wired |
| Wet holding | `storage-logistics.ts:788` | source-verified | Wired |
| Dryer capacity/heat damage | `drying.ts` dryer path; `registry/storage.ts` | source-verified | Wired |
| Bin prep spoilage | `storage-logistics.ts:666` (`binPrepSpoilageMultiplier`) | source-verified | Wired |
| Contractor fallback | `src/farmbench/engine/equipment-acquisition.ts:115` | source-verified | Wired |
| Grain only from a real haul | `applyHaulWorkOrder` requires the lot | source-verified | Wired |

## Full trace

- Public tool: `haul_load`, `store_grain`, `manage_storage` (action `dry_batch`), `hire_contractor`.
- Handler: haul settles into the elevator or bin; storage checks capacity and moisture.
- Engine mutation: lot moisture/quality/structure.
- Scheduler/Night: wet-holding clock and spoilage advance.
- Observation: storage status and dryer notices.
- Ledger/NAV: handling/drying fees; lot value.

## Source-verified specifics

- The dryer is a real bottleneck: a second truck can deliver faster than a 500 bu/h dryer processes wet grain, so the extra capital may not pay.

## Gaps

- `loadGrainHandlingCatalog` resolves crop handling profiles, not receiving assets.
