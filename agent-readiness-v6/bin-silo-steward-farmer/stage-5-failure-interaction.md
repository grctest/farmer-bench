# Stage 5 — Failure interaction

## Stage verdict

Partially functional. Failed bin/silo flags, Night spoilage multiplier and shrink postings are wired into the market/system path with supporting alerts; no runtime proof of a failure→repair→sale cycle was executed (source-verified; runtime not re-probed).

## Scope

Verify `inspect_infrastructure_asset` and `repair_infrastructure_asset`: failed flags, Night spoilage multiplier, shrink postings, sale-side effects and restoration without duplicate repair charges.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Infrastructure tools in `src/farmbench/tools/registry/infrastructure.ts`. | source-verified |
| Provider schema / fallback / aliases | `assetId`/`structureId` keys in fallback schemas. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Infrastructure inspect/repair invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (live caller `market-system.ts`), repair state write. | source-verified |
| Scheduler / Night caller | `createMarketSystem` applies the failed-asset spoilage factor each Night. | source-verified |
| Persisted state / invariants | `asset.failed` flags, inventory lots; `assertStateInvariants`. | source-verified |
| Observation | `get_infrastructure_status`, `BIN_DUST_FIRE_LOSS` enabling tool at `observe-alerts.ts:1443`. | source-verified |
| Ledger / NAV / scoring | Repair cost and shrink via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

Inspect a failed bin, repair it with cash, and the Night spoilage multiplier returns to normal; a subsequent sale uses unspoiled grade.

## Negative / guard path

A still-failed bin multiplies Night shrink and reduces sale grade; inspection reports the fail state without mutating assets. No duplicate-charge defect was confirmed.

## Citations

`src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`; `src/farmbench/engine/market-system.ts#createMarketSystem`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`; `src/farmbench/tools/registry/infrastructure.ts`.

## Stage findings

No stage-specific defect confirmed (source-verified).
