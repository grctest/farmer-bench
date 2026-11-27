# Stage 9 — Interaction with crops, livestock and storage

**Verdict: Partially functional.** Stored grain remains an inventory lot and does age; grade degradation and a persisted mycotoxin sample-grade rule are live. But the grade aging path splits across two writers, the mycotoxin gate is not applied at every sale outlet, and bin-entry safety is caller-attested rather than state-derived.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_spot`, `schedule_delivery`/`haul_load`, `manage_storage enter_bin`, `get_bin_safety_status`. |
| Reachable | Pass | Lot grade/moisture persisted from harvest (`engine/crop-completion.ts:1239-1248`). |
| Executed | Pass | `advanceStoredCropQuality` called from `engine/agronomy.ts:1365`; `grainGradeAfterAging` from `market-system.ts:355-361`. |
| Effective | Partial | Grade degrades and reaches sale value; universal mycotoxin gate missing (GB-05). |
| Observable + recoverable | Pass | `get_bin_safety_status`, `get_storage_status` sample-grade flag, specific `ENTRY_DENIED` code. |
| Settled + durable | Pass | Sales post ledger once; lot value persists shrink. |
| Repeatable + economical | Partial | Guard paths fail safely; economics not runtime-probed. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `advanceStoredCropQuality` degrades grade from real days/conditions | source-verified | `engine/crop-quality.ts#advanceStoredCropQuality` :465-511; called at `engine/agronomy.ts:1365` | Confirmed for lots with `storageQuality` record |
| `grainGradeAfterStorageDays` degrades grade | source-verified | `engine/crop-quality.ts#grainGradeAfterStorageDays` :900-919 | Confirmed (used by crop-quality sweep) |
| Mycotoxin ≥50 pushes lot toward sample grade | source-verified | `engine/drying.ts#mycotoxinRiskIndex` :565-585; `tools/registry/markets-tool-sell-spot.ts:381-393`; `tools/registry/logistics.ts:1163-1184` | Confirmed for spot + elevator haul |
| Every sale outlet enforces the same gate | source-verified | `engine/market-system.ts#settleLimitOrdersNight` :1175-1186 (`sellSpotLot` direct); `engine/markets.ts#sellSpotLot` :654 | **Not universal** (GB-05) |
| Mixing damage apportioned by `binMixingSpoilageShare` | source-verified | `engine/drying.ts#grainNightShrinkLoss` :240-245; `engine/elevator.ts#settlementGradeAfterStorage` :928-934 | Confirmed |
| Feed diversion cannot duplicate bushels | source-verified | `engine/storage-logistics.ts#consumeInventoryQuantity` :339-370; callers `engine/markets.ts:719`, `engine/value-added-processing.ts:496`, `engine/diversified-enterprises.ts:1116` | Confirmed for those callers |
| `binEntryAllowed` refuses O2 <19.5/crust/no harness/no observer with specific code | source-verified | `engine/drying.ts#binEntryAllowed` :740-754; `engine/bin-entry.ts#performBinEntry` :104-120 (`ENTRY_DENIED`, reasons) | Confirmed as a gate; inputs are caller-supplied (GB-07) |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`tools/registry/markets.ts`, lotId/productId/quantity aliases), `haul_load`/`schedule_delivery` (`tools/registry/logistics.ts`), `manage_storage action=enter_bin` (oxygenPct, crustedGrain, harnessUsed, standbyObserver, lotId), `get_bin_safety_status` (lotId). Generated schemas per `tools/input-schema-fallbacks.json`.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380-429`); `LIVESTOCK_ONLY_TOOLS` filter (`:485-517`) does not affect storage; `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`).
- **Handler.** `sell_spot` grade/mycotoxin block (`tools/registry/markets-tool-sell-spot.ts:350-414`); elevator logistics risk block (`tools/registry/logistics.ts:1145-1184`); `enterBin` (`tools/registry/storage.ts:361-375`); `performBinEntry` (`engine/bin-entry.ts:62-121`).
- **Engine mutation.** `sellSpotLot` (`engine/markets.ts:654`) consumes the lot via `consumeInventoryQuantity` (`engine/storage-logistics.ts:339-370`); `recordBinEntry` (`engine/bin-entry.ts:173-261`) appends a bounded entry and applies a dust/fire loss when risk > 60 (`BIN_DUST_FIRE_LOSS_THRESHOLD` :30); `advanceStoredCropQuality` rewrites quantity/value/grade from `storedYearIndex`/`storedDay` (`engine/crop-quality.ts:481-507`).
- **Scheduler/Night caller.** `advanceStoredCropQuality` runs in `engine/agronomy.ts:1365` on the `agronomy` tick slot (index 4); `grainGradeAfterAging`/`settlementGradeAfterStorage` run in `engine/market-system.ts:355-366` at `markets` (index 10); Night limit fills at `:1105-1232`.
- **Persisted state + invariants.** Lot `grade`, `moisturePct`, `wetHoldingHours`, `storageQuality`, `grainTemperatureC` (`engine/state/storage-state.ts:27-59`, `storage-logistics.ts:12-27`); `extendedSystems.binEntries` (`engine/bin-entry.ts:9-24`). `assertBinEntryState` (`bin-entry.ts:264-293`) validates bounded records; `assertStorageAssignments` (`engine/state/invariants.ts:371-440`) validates lot/storage pairing.
- **Observation/alert.** `get_bin_safety_status` returns `binDustFireRisk`, `advisory`, `lossRisk`, `enablingTool: 'bin_entry'` (`bin-entry.ts:124-170`); `get_storage_status` returns `mycotoxinRiskIndex` and `sampleGradeSuspected` (`observability.ts:160-177`); dust notice `BIN_DUST_FIRE_LOSS` (`bin-entry.ts:245-258`).
- **Ledger/NAV settlement.** Dust loss posts `losses`/`inventory` (`bin-entry.ts:223-231`); sales post cash/receivables through `sellSpotLot`/`postLedgerEntry` (`engine/markets.ts:654`, `engine/ledger.ts:132`); discounted lot value flows to NAV inventory (`engine/scoring.ts:452-462`).

## Findings

- **GB-05 (High)** — Night limit-order fills bypass the mycotoxin sample-grade gate.
- **GB-07 (Medium)** — bin-entry safety inputs are self-attested, with no persisted harness/observer/O2 source.
- **GB-03 (High)** — a dried lot still carries the wet clock that drives both spoilage and heating classification.

Historical cross-check: the `bin_entry` unknown-lot state corruption reported in `agent-readiness-v3` is closed — `performBinEntry` validates the lot before `recordBinEntry` (`engine/bin-entry.ts:85-103`) and `assertBinEntryState` rejects unknown lot ids (`:270-275`).
