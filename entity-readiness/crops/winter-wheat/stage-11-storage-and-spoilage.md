# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

**Verdict: Fully functional.** Ideal/safe moisture, bin prep multipliers, mixing spread, wet-holding clocks, silo heating, Night shrink, grade aging, drying and aeration all run and feed the sale price. No wheat-specific defect was found in this stage.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Ideal/safe storage 12–13.5% | `grain-handling.json:63,64` winter_wheat row | source-verified | Exposed | pass |
| 180-day fresh prep; 0.6 prepped / 0.45 baited / 1.0 unprepped multipliers | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED`, `binPrepSpoilageMultiplier`; `lat.md/crop-operations.md:22-23` committed-artifact | source-verified + committed-artifact | Effective | pass |
| `binMixingSpoilageShare` spreads damage past a moisture spread | `storage-logistics.ts#binMixingSpoilageShare:595`, used via `drying.ts#grainNightShrinkLoss:236-295` and `market-system.ts:309-331` | source-verified | Effective | pass |
| `siloHeatingRisk` fires above ~20% moisture/20 °C/day | `storage-logistics.ts#siloHeatingRisk:441`, `#siloHeatingRiskLots:463`; fired at `market-system.ts:334-350` with a provisional 25 °C warm-grain assumption | source-verified | Effective | pass |
| `advanceWetHoldingClocks` runs at Night | `market-system.ts:233-252`; `storage-logistics.ts#advanceWetHoldingClocks:263` | source-verified | Executed | pass |
| `mycotoxinRiskIndex` (Fusarium/DON path) pushes toward sample grade | `drying.ts#mycotoxinRiskIndex:565`; applied at sale `markets-tool-sell-spot.ts:381-393`; `bin-entry.ts:51` | source-verified | Effective | pass |
| `safeStorageMoisture`, `estimateDrying`, `planDryerBatch`, `aerationEquilibriumMoisturePct` live | `drying.ts:68,79,470,515`; tools at `registry/storage.ts:416,888,945` | source-verified | Executed | pass |
| `advanceStoredCropQuality` / `grainGradeAfterStorageDays` run at Night and feed price | `agronomy.ts:1365` → `crop-quality.ts#advanceStoredCropQuality:465`, `#grainGradeAfterStorageDays:900`; `market-system.ts:355-366` | source-verified | Effective | pass |
| Drying is dry-matter conserving; heat damage only above stated temperature | `drying.ts#dryGrainLot`, `#heatDamagePct` (input temperature gate); `crop-quality.ts#grainGradeAfterDrying:889` | source-verified | Effective | pass |
| Bin-entry safety gate exists | `bin-entry.ts#binEntryAllowed`, `registry/storage.ts` bin_entry action validates lots (`lat.md/agent-readiness.md:71` committed-artifact) | source-verified + committed-artifact | Executed | pass |

## Full trace

**Public tool/action + exact schema.** `manage_storage` (storage domain, `*`) actions include `bin_entry`, `prep_bin`, `dry_batch`, `aerate`, `store`; `get_storage_risk` publishes `equilibriumMoisturePct` and per-lot `mycotoxinSampleGradeThreshold` (`observability.ts:150-179`); `get_field_status` publishes `predictedHarvestMoisture`. (source-verified)

**Registration/availability predicate.** One `manage_storage` entry (`registry/storage.ts:1018`) and one `get_storage_risk` entry; uniqueness at `registry.ts:432-441`; `phase: '*'`. `bin_entry` validates the lot before mutating state. (source-verified)

**Handler.** `registry/storage.ts#storageToolEntries` dispatches actions to `drying.ts#estimateDrying`, `#planDryerBatch`, `safeStorageMoisture`, `#binEntryAllowed` and `crop-quality.ts#grainGradeAfterDrying`. (source-verified)

**Engine mutation.** `market-system.ts#createMarketSystem` Night pass rewrites `inventory[].quantity` (shrink), `valueCents`, `grade` (aging), and emits `WET_HOLDING_LIMIT` / `SILO_HEATING` notices (`market-system.ts:233-369`); `agronomy.ts:1365` ages stored quality; `storage-logistics.ts#consumeInventoryQuantity` handles removals. (source-verified)

**Scheduler/Night caller.** `systems.ts:166-200` registers agronomy and market systems; `runNightDomainPasses` (`labor-system.ts:583,1070`) keeps nightly domains alive on owner-only farms. (source-verified)

**Persisted state + invariants.** Lots persist moisture, test weight, grade, storage structure, wet-holding hours/limit, storage quality and bin-prep records; `assertStateInvariants` validates wet clocks and storage IDs (`state/invariants.ts:380-417`), and shrink quantizes to safe integers (`lat.md/crop-operations.md:51` committed-artifact). (source-verified)

**Observation/alert.** `get_storage_risk` publishes air/humidity/equilibrium moisture and per-lot risk; `observe-alerts.ts` emits `WET_HOLDING_LIMIT`, `SILO_HEATING` and prep notices. (source-verified)

**Ledger/NAV settlement.** `grainNightShrinkLoss` reduces quantity and value proportionally (`market-system.ts:351-354`); `settledLotPriceCents` caps cash at the graded quote, so a badly stored lot visibly earns less through `GRADE_DISCOUNTS` and the sample-grade override. (source-verified)

**Exact source symbols.** `drying.ts#safeStorageMoisture:68`, `#estimateDrying:79`, `#grainNightShrinkLoss:236`, `#planDryerBatch:470`, `#aerationEquilibriumMoisturePct:515`, `#mycotoxinRiskIndex:565`; `storage-logistics.ts#advanceWetHoldingClocks:263`, `#siloHeatingRisk:441`, `#binMixingSpoilageShare:595`, `#binSpoilageLossBu:623`; `crop-quality.ts#advanceStoredCropQuality:465`, `#grainGradeAfterDrying:889`, `#grainGradeAfterStorageDays:900`; `market-system.ts:233-369`; `agronomy.ts:1365`; `bin-entry.ts#binEntryAllowed`. (source-verified)

**Findings touching this stage.** None. The Fusarium/DON *upstream* driver is WW-03; storage itself is intact. See `findings-and-fixes.md`.
