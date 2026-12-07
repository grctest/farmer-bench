# Findings and fixes: Ventilated root cellar / root store

Counts: **Critical 0 · High 0 · Medium 3 · Low 1**.

---

## RC-01 - `build_root_storage` is registered in the `operations` domain, not `storage`

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts` lines 496-504.
- **Why it matters:** an agent reasoning inside the storage tool surface
  (`manage_storage`, `store_root_crop`, `configure_root_store`) will not find the build tool
  where it expects it. `store_root_crop` only points at it via `enablingTool:
  'build_root_storage'`. This is discoverability friction, not a dead loop.
- **Fix:** move the entry into `storageToolEntries` (storage domain) or alias it there.
- **Positive regression:** from the storage domain alone, the agent can build and then
  store a potato lot.
- **Negative regression:** a duplicate registration in both domains must be rejected by the
  registry parity check.

## RC-03 - Cure/hold phases collapse into lot-day arithmetic

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
  (lines 1330-1332, 1414-1467).
- **Why it matters:** the documented potato cure (13-16 C, 10-14 d) followed by hold
  (4-10 C, 90-95% RH, 7-14 d) is not modeled as two timed phases with their own bands.
  Decay is one elapsed-day curve from the stored day; cure only exists as `curingDays`
  metadata and holding temp/RH are read where present. An interrupted or overlong cure has
  no distinct consequence beyond the generic curve.
- **Fix:** model a cure phase and a hold phase with explicit day windows and temperature
  bands driving the loss multiplier, in `advanceStoredCropQuality`.
- **Positive regression:** a lot cured 12 days at 15 C then held at 6 C loses less than one
  cured 30 days at 15 C.
- **Negative regression:** a lot stored at 4 C with no cure must not be treated as cured.

## RC-04 - Failed-structure .25 spoilage step does not reach root stores

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/crop-quality.ts` lines 1448-1457 versus
  `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (1172-1200).
- **Why it matters:** root decay scales only by `rootStructureConditionFactor(condition)`.
  A root cellar whose linked infrastructure asset is `failed` gets no extra .25 step, so a
  failed cellar can store near a healthy one if its numeric condition is still high. The
  documented failed-structure penalty is not applied to roots.
- **Fix:** fold `failedStorageSpoilageFactor` (asset-scoped) into the root monthly-loss
  multiplier in `advanceStoredCropQuality`.
- **Positive regression:** with the cellar's asset failed, a root lot loses materially more
  than the same lot in a healthy cellar at equal condition.
- **Negative regression:** a healthy cellar at condition 70 must lose the same as today.

## RC-05 - `ROOT-STORE-n` creation path does not exist

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#nextRootStructureId`
  (193-208).
- **Why it matters:** the entity is documented as `ROOT-STORAGE-n` / `ROOT-STORE-n`, but the
  generator only ever emits `ROOT-STORAGE-n` and merely avoids colliding with a legacy
  `ROOT-STORE-n`. The second prefix is a doc/legacy artifact, not a creation path.
- **Fix:** update the documentation to say only `ROOT-STORAGE-n` is created, or accept and
  normalize both prefixes on read.
- **Positive regression:** an opening that already has `ROOT-STORE-1` gets `ROOT-STORAGE-2`.
- **Negative regression:** a caller supplying a duplicate id is refused with `DUPLICATE_ID`.
