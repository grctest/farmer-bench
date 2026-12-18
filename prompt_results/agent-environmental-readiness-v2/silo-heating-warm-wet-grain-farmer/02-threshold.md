# Stage 2 — Threshold: does `siloHeatingRisk` apply the shared grain gate and the lower oilseed gate from state?

**Question (prompt §3.2):** does `siloHeatingRisk` apply the shared grain threshold and the
lower oilseed threshold from state?

**Answer: yes.** Both thresholds live in one module and the oilseed choice is derived from
persisted lot state (`storageQuality.handlingClass === 'oilseed'`). The thresholds
themselves are code-level provisional constants, not catalog rows.

## What works

- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_GRAIN_THRESHOLDS` (1018–1022):
  `{ moisturePctAbove: 20, temperatureCAbove: 20, holdingHoursAbove: 24 }`.
- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` (1031–1035):
  `{ moisturePctAbove: 15, temperatureCAbove: 15, holdingHoursAbove: 12 }` — strictly
  lower on all three axes, so oilseed self-heats sooner. Documented as a provisional
  estimate/low band.
- `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` (1039–1062) validates inputs
  (moisture 0–100, finite temperature, non-negative hours), picks `gate = oilseed ?
  SILO_HEATING_OILSEED_THRESHOLDS : SILO_HEATING_GRAIN_THRESHOLDS` (1054–1056), and returns
  the AND of the three exceedances (1057–1061).
- `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` (1069–1094) applies the
  same predicate across a lot list and derives the oilseed flag from
  `lot.storageQuality?.handlingClass === 'oilseed'` (1090) — i.e. from state, not a caller
  assertion.
- The Night predicate (`src/farmbench/engine/market-system.ts`:657–662) and the observation
  readout (`src/farmbench/engine/drying.ts#grainStorageRiskReadout`:1795–1797) both call the
  same `siloHeatingRisk` with the same oilseed derivation
  (`lot.storageQuality?.handlingClass === 'oilseed'`). There is no second threshold table.
- The proposed event's gate fields are *derived from the same constants*
  (`SILO_HEATING_EVENT_PROPOSAL.rollRule.moisturePctAbove`, `.oilseedGate`, etc. —
  storage-logistics.ts:1113–1116), so if it were ever wired it could not disagree with the
  live notice/loss.

## What is broken or missing for the agent

- **Thresholds are constants, not state/catalog-driven.** The phrase "from state" is true
  only for the *classification* (handling class stamped on the lot). The numeric gates
  (20/20/24 and 15/15/12) are hard-coded and marked provisional; an agent cannot discover
  or adjust them through any tool, and there is no grain-handling catalog row for them.
  This does not block a profitable year — the loss is deterministic — but it means the
  "calibrated" claim in docs is a label, not an authority an agent can query.
- **AND gate can mask a single extreme channel.** A very wet but cool lot, or a warm lot
  with short holding hours, is reported safe because all three must exceed together. That
  is a modelling choice, not a defect; it is disclosed here so an agent does not assume
  any one channel suffices.

## Fix (file/symbol level)

1. If catalog authority is desired, add grain/oilseed heating-threshold rows to
   `src/farmbench/catalog/data/grain-handling/` and have
   `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_GRAIN_THRESHOLDS` /
   `#SILO_HEATING_OILSEED_THRESHOLDS` resolve from `loadCatalogBundle` with the current
   values as fallbacks. Keep `siloHeatingRisk` as the single predicate consumer so the
   notice/loss cannot drift.
2. Publish the active thresholds through `src/farmbench/tools/registry/observability.ts#get_storage_status`
   (alongside `provisionalGrainTemperatureC`) so a text-only agent can see the exact gate it
   is being scored against.

## Design-doc anchors

- `lat.md/crops.md#Yield and harvest` — stored moisture/shrink is a first-class lot property.
- `lat.md/crop-operations.md#Hauling and storage` — `siloHeatingRisk` and wet-holding clocks
  are named as the storage-logistics authorities; oilseed handling class is the classifier.
- `lat.md/environmental-systems.md#Environmental readiness integration` — event proposals
  are expected to share the live predicate; verified structurally (derived constants).
