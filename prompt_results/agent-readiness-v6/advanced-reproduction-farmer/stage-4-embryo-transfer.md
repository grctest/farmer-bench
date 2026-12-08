# Stage 4 - Embryo transfer

Does `transfer_embryo` handle donor/recipient schema aliases, compatible owned herds, an open recipient, cost, seeded success and records on both sides?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Registered (`src/farmbench/tools/registry/advanced-reproduction.ts:46-87`); handler accepts `donorHerdId`/`donor_id`/`donorId` and `recipientHerdId`/`recipient_id`/`recipientId` (`:57-68`), and the fallback schema now admits them (`input-schema-fallbacks.ts:253-266,287-315`; aliases `registry-types.ts:325-326`). AR-01 re-checked and invalidated. |
| Reachable | Pass | Requires two distinct existing herds of the same breedable species and an open recipient (`src/farmbench/engine/advanced-reproduction.ts:368-393`). |
| Executed | Pass | Handler calls `transferEmbryo` (`tools/registry/advanced-reproduction.ts:71-77`). |
| Effective | Pass | Cost posts; seeded success sets `breeding` and `embryoDonorGenetics` on the recipient (`engine/advanced-reproduction.ts:408-452`). |
| Observable/recoverable | Pass | `VALIDATION_ERROR`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `FEEDLOT_NOT_BREEDABLE`, `BREEDING_NOT_READY`, `INSUFFICIENT_FUNDS`. |
| Settled/durable | Pass | Unique id `ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` (`:413`). |
| Repeatable | Partial | Transfer records are unbounded and appended only to the recipient (AR-03). |

## Trace

- Public tool/action: `transfer_embryo`.
- Exact schema: donor/recipient ids (see AR-01).
- Registration/availability: `advancedReproductionToolEntries`.
- Handler: invoke -> `transferEmbryo`.
- Engine mutation: recipient `advancedReproduction.transfers`, `breeding`, `embryoDonorGenetics`; donor genetics stamped from the persisted ledger (`:336-358`).
- Scheduler/Night caller: parturition forecast row is `forecastOnly`; real birth is `breeding.daysBred` (`:453-477`).
- Persisted state/invariants: transfer record; `assertExpansionState` validates fields but not a length cap (`src/farmbench/engine/state/invariants-extra.ts:607-625`).
- Observation/alert: status tool.
- Ledger/NAV: `veterinary` debit / `cash` credit 250,000 cents.
- Source symbols: `#transferEmbryo`, `#EMBRYO_TRANSFER_SUCCESS`.
- Evidence class: source-verified.

## Notes

The donor receives no transfer record; only the recipient's list grows. The forecast parturition row also uses `Math.min(365, ...)` for `dueDay` while keeping the current `dueYearIndex`, so a transfer late in the year projects a due date far earlier than one gestation.
