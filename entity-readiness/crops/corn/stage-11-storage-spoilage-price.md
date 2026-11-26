# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Drying, bin prep,
wet-holding, Night shrink/mixing/heating, mycotoxin→sample-grade and grade→price are all
live. Drying is dry-matter conserving; heat damage is temperature-gated; bin entry is a
validated gate.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Safe storage 13–15%, fresh bin prep 180 d, multipliers 0.6/0.45/1.0 | S | `catalog/data/grain-handling.json`; `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED/#BAITED`; `lat.md/crop-operations.md:23` |
| `estimateDrying` / `planDryerBatch` / `dryerBatchFuelGallons` live | S | `drying.ts:79,420,470`; `tools/registry/storage.ts:416,888` |
| `aerationEquilibriumMoisturePct`, `safeStorageMoisture` live | S | `drying.ts#515,#68`; `storage.ts:945,1290`; `observability.ts:156` |
| `advanceStoredCropQuality` → `grainGradeAfterStorageDays` persists grade | S | `crop-quality.ts#465:494-507`, `#900`; `agronomy.ts:1363-1366` |
| `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `binMixingSpoilageShare`, `siloHeatingRisk` live at Night | S | `storage-logistics.ts:263,595,441`; `drying.ts#236`; `market-system.ts:233,326,336` |
| `mycotoxinRiskIndex ≥ 50` → sample grade at sale | S | `drying.ts#565`; `markets-tool-sell-spot.ts:381-393` |
| `binEntryAllowed` is a real gate, not a free action | S | `drying.ts#740`; `engine/bin-entry.ts:77`; `tools/registry/operations.ts:476` |
| `storageCapacityAvailable` bounds intake | S | `storage-logistics.ts#229`; `storage.ts:711,1128,1156` |

## Full trace

- **Public tool / action + schema.** `manage_storage` (`action: dry_batch`, `bin_prep`,
  `aerate`, `store_lot`, `move_lot`) in `tools/registry/storage.ts` — registered once in
  `tools/registry.ts#TOOL_REGISTRY:380`; `get_storage_status` observability. Schemas via
  `#exportToolSchemas:586`; validation `tool-validation.ts#39`; aliases
  `registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** `availableToolsForState:498` gates by phase;
  storage capacity and bin-entry gates are enforced in the handler, not the registry.
- **Handler.** `storage.ts:416` calls `planDryerBatch`, `:888` calls `estimateDrying`,
  `:945` calls `safeStorageMoisture`, `:711-717,1128-1156` call `storageCapacityAvailable`;
  `operations.ts:476` and `bin-entry.ts:77` call `binEntryAllowed` and
  `mycotoxinRiskIndex` before accepting a lot.
- **Engine mutation.** `drying.ts#estimateDrying:79` computes target moisture/fuel;
  `drying.ts#236 #grainNightShrinkLoss` combines wet/open-air/bin decay, bin-mixing share
  and root conversions; `crop-quality.ts#advanceStoredCropQuality:465` regrades via
  `grainGradeAfterStorageDays:900`, rounds quantity and persists `storageLossPct`
  (`:494-507`) — dry-matter conserving quantity math, zero on a no-op night (`:509-510`);
  `storage-logistics.ts#advanceWetHoldingClocks:263`, `#siloHeatingRisk:441`,
  `#binMixingSpoilageShare:595` price wet/warm/mixed storage; `market-system.ts:293-369`
  writes reduced quantity/value and settlement grade to inventory each Night.
- **Scheduler / Night caller.** `agronomy.ts:1363-1366` calls `advanceStoredCropQuality`
  on Night; `market-system.ts:233,326-369` runs wet-holding and shrink every phase window
  with Night-specific grade aging; `runNightDomainPasses` covers owner-only farms.
- **Persisted state + invariants.** `InventoryLotState.{moisturePct,grade,valueCents,
  storageStructureId,storageQuality,wetHoldingHours}` (`state/storage-state.ts`);
  `failedStorageSpoilageFactor` from infrastructure (`land-water.md:55`) also read on the
  sale side (`market-system.ts`); `invariants.ts:89`, `assertNonNegativeInteger`.
- **Observation / alert.** `get_storage_status`, `get_field_status`, `observe-views.ts:367-395`
  publish `mycotoxinRiskIndex`; `SILO_HEATING` and `WET_HOLDING_LIMIT` notices name the
  recovery tool (`market-system.ts:237-252,342-350`).
- **Ledger / NAV settlement.** `settledLotPriceCents:108` prices the aged/wet lot;
  sample grade from mycotoxin (`:381-393`) cuts cash; NAV reads graded inventory
  (`scoring.ts#scoreFarmRun:813`).
- **Exact symbols.** `drying.ts:68,79,236,420,470,515,565,740`;
  `storage-logistics.ts:229,263,441,595,623`; `crop-quality.ts:465,900`;
  `market-system.ts:233,293-369`; `storage.ts:416,888,945`; `bin-entry.ts:77`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ (Night systems run) · Effective ✓ (spoilage changes
quantity, grade and cash) · Observable+recoverable ✓ (notices + `dry_batch`) ·
Settled+durable ✓ (inventory persists across ticks/year) · Repeatable+economical — not
runtime-probed.
