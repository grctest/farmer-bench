# Stage 6 — Lot IDs and no bushel fallback (flower-zone specialist)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `consumeInventoryQuantity` and postharvest lot minting; verify a zone cut lot cannot be sold or consumed as a grain lot, duplicate lot IDs are rejected, and field-level rollup keeps provenance.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`process_harvest_lot`); `src/farmbench/tools/registry/markets.ts#marketsToolEntries:214` | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802` | source-verified | — |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_ID` on bad lot. |
| Handler | `src/farmbench/engine/postharvest.ts#processHarvestLot:370` | source-verified | Collision-checked `*-GRADED` id (`postharvest.ts:444-452`). |
| Engine mutation | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481`; `src/farmbench/engine/postharvest.ts#lotQuantityKg:166`, `#kgToLotUnit:197` | source-verified | One-time consumption; weight converters. |
| Scheduler / Night caller | `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Night ages lots. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate:257` | source-verified | Unique ids; spoil/withdrawal gates. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Persisted-value pricing. |

## Positive path

Lot integrity is real for catalog crops: `processHarvestLot:370` mints a collision-checked unique graded id (`postharvest.ts:444-452`), `assertStateInvariants:102` rejects duplicate ids, `consumeInventoryQuantity:481` consumes once, and `gradedLotSaleGate:257` blocks spoiled/withdrawn lots. Older unit/day-key defects are closed (historical).

## Negative / guard path

No zone flower lot can be minted (Stages 3–5), so the "cannot be sold as a grain lot" test is vacuous. `fieldRollupCropId:998` still collapses zone stands to one crop id, so provenance is not preserved per zone at rollup. Because `unit` is a free string (`storage-state.ts:39`) with no zone/enterprise tag, a `bu` fallback remains possible for any lot; there is no guard tying a zone cut lot to a non-grain unit.

## Findings

- **FZ-04 / FZ-05 (Critical/High):** preserve per-zone provenance at `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:998` and add a zone-unit guard at `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:481`.
