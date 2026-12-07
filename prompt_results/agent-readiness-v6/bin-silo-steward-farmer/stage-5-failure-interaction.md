# Stage 5 - Failure interaction

Inspect/repair of failed bins and silos, spoilage multipliers and restoration.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `inspect_infrastructure_asset`, `repair_infrastructure_asset` (`src/farmbench/tools/registry/infrastructure.ts`). |
| Reachable | pass | Needs a failed asset. |
| Executed | pass | Repair restores the asset and posts cost. |
| Effective | pass | Failed storage raises the Night spoilage multiplier (`src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `:1172`). |
| Observable/recoverable | pass | Status flags failed assets; repair is the recovery path. |
| Settled/durable | pass | Repair charge is once-keyed; state persists. |
| Repeatable/economical | pass | Repeated repair on a healthy asset is refused. |

## Trace

- Public tool/action and schema: `inspect_infrastructure_asset {assetId}`, `repair_infrastructure_asset {assetId}`.
- Registration/availability: provider-visible.
- Handler: infrastructure registry entries.
- Engine mutation: structure failed flag and repair ledger.
- Scheduler/Night caller: `failedStorageSpoilageFactor` in the Night shrink path (`src/farmbench/engine/market-system.ts:526-528`).
- Persisted state/invariants: failed flag, repair stamp.
- Observation/alert: infrastructure status, storage risk.
- Ledger/NAV: repair debit.
- Source symbol: `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (`:1172`); `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` (`:1018`).
- Evidence class: source-verified.

## Notes

The failed-asset multiplier is applied only when the lot is stored and the
structure resolves (`market-system.ts:526-528`), so a failed bin cannot be
bypassed by moving after spoilage begins - the move path drops stale co-storage
stamps (`storage-logistics.ts:940-957`).
