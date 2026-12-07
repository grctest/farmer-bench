# Stage: storage-kind loss

Design intent: `lat.md/crops.md#Forage enterprise` and `lat.md/crop-operations.md#Hauling and storage` say storage choice has physical consequences.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | bale storage choices surfaced in the work-order tool (`src/farmbench/tools/registry-work-order-forage.ts:360-365`). |
| Reachable | Yes | `FORAGE_STORAGE` ids validated (`src/farmbench/engine/forage.ts:930-931`). |
| Executed | Yes | `baleForage` mints a lot with `storageId` (`:1078-1093`). |
| Effective | Yes | `advanceForageNight` applies `profile.monthlyLossPct` per night (`:702-729`). |
| Observable/recoverable | Yes | storage bands exposed (`src/farmbench/engine/observe.ts:533`); `sell_forage` recovery path. |
| Settled/durable | Yes | `ForageLotRecord.quantityKg` persisted; depleted lots pruned (`:867`). |
| Repeatable/economical | Yes | Night pass every day. |

## Per-stage trace

- **Tool/schema:** storage kind is a bale-order argument; capacity per kind (`src/farmbench/engine/forage-constants.ts:22-29`).
- **Registration/availability:** `advanceForageNight` wired at `src/farmbench/engine/labor-system.ts:502`.
- **Handler:** `baleForage` refuses severe moisture (`WET_BALING_COMBUSTION_RISK`) and full storage (`STORAGE_FULL`) (`src/farmbench/engine/forage.ts:922-924`, `:994-1023`).
- **Engine mutation:** daily loss `monthlyLossPct/100/30`, x1.6 when moisture > 22 (`:712-729`).
- **Scheduler/Night caller:** Night labour pass.
- **Persisted state/invariants:** lot quantity and inventory quantity reduced together (`:727-730`).
- **Observation/alert:** status views.
- **Ledger/NAV:** inventory value falls with quantity; no ledger entry for ordinary spoilage (F-L2).
- **Source symbol:** `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `src/farmbench/engine/forage.ts#advanceForageNight`.
- **Evidence class:** source-verified.
