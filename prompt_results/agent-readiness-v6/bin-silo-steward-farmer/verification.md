# Verification ledger — bin-and-silo steward farmer

**Method:** current source and `lat.md/` design docs only. No `bun test`, no full check chain, no live model/provider call, no fixed-seed public-dispatcher probe. One static inspection of `exportToolSchemas()` was used to confirm the provider-facing property sets; it is reported as **source-verified (static)** and is **not** a runtime behavior probe. Runtime behavior was **not re-probed**.

## Claim labels used

- **source-verified** — derived from current source/docs (including static schema inspection).
- **committed-artifact** — a dated checked-in file; treated as evidence of what it recorded, not proof of today's behavior. None relied on for the verdict.
- **runtime-probed** — would require a dispatcher/test run. **None in this audit.**
- **historical** — prior-audit lead. Only the prompt's implementation notes were used, and they were re-verified against source.

## Section 4 symbol / caller verification

| Required symbol (prompt §4) | Current owner / file | Live caller(s) found | Verdict | Label |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | `src/farmbench/tools/registry.ts:844-905` | assembled from `orderedTools`; `findTool`, `availableToolsForState`, `exportToolSchemas` | live; duplicate name throws at construction | source-verified |
| `tools/registry.ts#providerVisibleTools` | `registry.ts:968-970` | `exportToolSchemas`, `providerToolsForSession`, `installRegisteredToolNames` | live; filters `placeholder`/`agentSafe` | source-verified |
| `tools/registry.ts#availableToolsForState` | `registry.ts:1054-1088` | dispatcher/session prompt generation | live; storage tools un-gated by domain/prerequisite | source-verified |
| `tools/registry.ts#exportToolSchemas` | `registry.ts:1157-1217` | `providers/prompt.ts#providerToolsForSession:1076` | live; emits narrowed generated schemas | source-verified (static) |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `#fallbackArgKeysFor` | `input-schema-fallbacks.ts:297`, `:1401` | `registry.ts#fallbackInputSchema`, `tool-validation.ts` | live; full `manage_storage` keys present in JSON but description-filtered out of provider schema | source-verified (static) |
| `runner/tool-validation.ts#validateToolArgs` | `runner/tool-validation.ts` | dispatcher `invokeToolCore` | live; domain-wide closed validation accepts raw keys native callers pass | source-verified |
| `tools/registry-types.ts#normalizeToolArgKeys` | `registry-types.ts:354-402` | dispatcher invoke boundary | live; mirrors snake↔camel only, no semantic aliases | source-verified |
| `runner/dispatcher.ts#invokeTool` | `runner/dispatcher.ts` | sessions/CLI/UI | live; guards + idempotency; **not re-probed** | source-verified |
| `tools/registry/storage.ts#storageToolEntries` | `storage.ts:2344-...` | registry assembly | live; `manage_storage` order 25, `store_grain` 26, `store_root_crop` 26.5 | source-verified |
| `tools/registry/observability.ts#getStorageStatus` | `observability.ts:234-399` | `observabilityToolEntries:2903` | live; regime-free weather (M-42-4) | source-verified |
| `engine/drying.ts#grainStorageRiskReadout` | `drying.ts:1755-1844` | `preSaleStorageRiskView` ← `getStorageStatus`; sale-side context shared | live | source-verified |
| `engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `#BIN_PREP_COST_CENTS` | `storage-logistics.ts:674-704`, `:346` | `market-system.ts:623`; `storage.ts#prepBin:903,935` | live; empty-bin fraction enforced at Night | source-verified |
| `engine/market-system.ts#createMarketSystem` | `market-system.ts:433` | Night/system loop | live; prep/failed/heating/shrink/grade sequence | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable`, `#binMixingDecision`, `#transferGrainLot`, `#rootQuantityCwt` | `:762`, `:1168`, `:920`, `:141` | `storage.ts#store_grain`, `#moveStorageLot`, Night spread | live | source-verified |
| `engine/drying.ts#aerateGrainLot`, `#aerationEquilibriumMoisturePct`, `#advanceWetHoldingClocks` | `drying.ts:2138`, `:1191`; `storage-logistics.ts:796` | `storage.ts#aerateStorage`; `market-system.ts:528` | live; H-42-1 fixed | source-verified |
| `engine/drying.ts#grainNightShrinkLoss`, `#siloHeatingRisk`, `infrastructure-assets.ts#failedStorageSpoilageFactor` | `drying.ts:726`, `storage-logistics.ts:1039`, `infrastructure-assets.ts:1203` | `market-system.ts:665-682`, `:631` | live; M-42-2 fixed | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality`, `markets.ts#grainGradeAfterAging`, `elevator.ts#settlementGradeAfterStorage` | `crop-quality.ts:1264`, `markets.ts:1189`, `elevator.ts:1167` | Night `createMarketSystem:703-751`, `ageStoredGrainGradesNight:215` | live; disjoint single writers | source-verified |
| `tools/registry/logistics.ts#logisticsToolEntries`, `elevator.ts#elevatorMoistureDisposition`, `#inspectionDefectReveal`, `market-sale-paths.ts#settledLotPriceCents` | `logistics.ts`, `elevator.ts:384/772`, `market-sale-paths.ts:476` | `settle_elevator` invoke; `sell_spot` invoke | live; caller prices rejected, drying credit applied | source-verified |
| `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `engine/bin-entry.ts#assertBinEntryState` | `ledger.ts:150`, `scoring.ts`, `invariants.ts:127`, `bin-entry.ts:444` | storage/aeration/repair/settlement writes; tick/facade | live; inventory value in NAV (`scoring.ts:771-779`) | source-verified |
| New/relevant: `drying.ts#MAX_DRYING_AIR_TEMP_C` | `drying.ts:1893` | dryer-air enforcement / dry-bean band | live constant | source-verified |
| New/relevant: `infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | `infrastructure-assets.ts:132`, used `:1825` | cold-store flood exposure | live constant | source-verified |
| New/relevant: `crop-quality.ts#publishedTestWeightBandForCrop` | `crop-quality.ts:2669`, used `:2713/:2734` | `settlementGradeCapForLot`, `topGradeFloorForCrop` | live | source-verified |

## Reachability / availability check for the persona's tools

| Tool | Phase | Domain | Registry gate | Provider schema admits required args? | Label |
|---|---|---|---|---|---|
| `get_storage_status` | `*` | observe | none | yes (`lot_id` → `lotId`) | source-verified (static) |
| `get_infrastructure_status` | `*` | operations | none | n/a (no required args) | source-verified |
| `get_bin_safety_status` | `*` | storage | none | `lot_id` present | source-verified (static) |
| `manage_storage` (`prep_bin`/`aerate`/`move`) | `M/A/E` | storage | none | **no** — `structureId`, `lotId`, `airflowHours`, `baited` absent | source-verified (static); C-42-1 |
| `store_grain` | `M/A/E` | storage | none | yes (`lot_id`, `structure_id`) | source-verified (static) |
| `inspect_infrastructure_asset` | `M/A/E` | operations | seed required at handler | yes (`asset_id`) | source-verified (static) |
| `repair_infrastructure_asset` | `M/A/E` | operations | cash/condition gates | yes (`asset_id`) | source-verified (static) |
| `sell_spot` | `E` | markets | delivery/standing/lien gates | `crop`, `lotId`? — static schema has `crop` but not `lotId`; `scheduleHaul` absent | source-verified (static); note below |
| `settle_elevator` | `M/A/E` | logistics | lot at elevator, standing/lien/graded gates | `lot_id`/`ticketId`/`quantity_bu` present | source-verified (static) |

**Additional note (not separately ranked).** The static provider schema for `sell_spot` exposes `crop`, `crop_id`, `dryingTempC`, `moisturePct`, `shrinkPct`, etc., but **not** `lotId`/`lot_id` or `scheduleHaul`/`enforceDelivery` is present (`enforceDelivery` absent; `scheduleHaul` absent). The handler and prompt (`prompt.ts:154`, `prompt.ts:163`) tell the agent to pass `lotId` and `scheduleHaul`. This is the same description-narrowing mechanism as C-42-1/H-42-2 but is secondary for this persona because the elevator chain (`settle_elevator`) remains expressible. Recorded here for completeness, not ranked as a new finding.

## Idempotency / rollback / caller-control checks

- **Idempotency:** duplicate `manage_storage` name throws at registry construction (`registry.ts#TOOL_BY_NAME`); `store_grain` and `moveStorageLot` return `OK`/`moved:false` on repeat; `settle_elevator` uses `elevatorSettlementTicketId` and `ALREADY_SETTLED`; co-storage isolation uses `coStorageIsolationOnceKey`; repair guarded by `NO_REPAIR_NEEDED`. **source-verified.**
- **Rollback:** `invokeBatch` applies calls independently with no batch-level rollback (`tools.md#Dispatcher sessions`; `session-snapshot.ts#restoreSessionMutable` unused by dispatcher). Storage failures return the original state. **source-verified.**
- **Caller-controlled economics:** aeration cost/rate engine-owned; caller air args ignored; sale prices engine-derived and caller price keys rejected (`CALLER_PRICING_IGNORED`); shrink/dockage/grade from persisted lot truth; drying fee credited from `dryingFeePaidCents`. **source-verified.**
- **Units/integers:** oilseed lb→bu via catalog test weight; `rootQuantityCwt` for cwt/short tons; shrink quantized to safe-integer quantities; lot quantities and money are safe integers at settlement. **source-verified.**
- **Horizon/phase boundaries:** wet clocks advance per phase window; Night shrink/grade run only at `clock.phase === 'night'`; no bearing period exceeding the 365-day horizon was found in the storage path. **source-verified.**

## Verdict restatement

- **Technical support:** Partially functional — engine loop live and internally coherent; provider surface blocks the persona's core conditioning actions (C-42-1/H-42-2).
- **Economic viability:** Not verifiable — no authorized fixed-seed dispatcher probe and no committed artifact establishing this persona's profitability.
- **Runtime behavior:** not re-probed. No finding in this audit claims a runtime success.
