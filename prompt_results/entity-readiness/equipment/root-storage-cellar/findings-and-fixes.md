# Findings and fixes: Ventilated root cellar / root store

Counts: **Critical 0 · High 0 · Medium 3 · Low 1**.

Enhancement pass: **2 confirmed, 2 corrected, 0 invalidated, 0 new** (details inline and in the summary). Note: the file numbers findings RC-01, RC-03, RC-04, RC-05 - there is no RC-02 section in this revision; the gap is a report-numbering artifact, not a source claim.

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

Re-verified: `operations.ts:496-504` (`name: 'build_root_storage'`, `domain: 'operations'`, order 59.7); the handler prices from `rootStoreBuildQuoteCents` and refuses cash/owner-hours/duplicate ids at `:519-555` (source-verified). Fix is valid; aliasing avoids moving the order sequence.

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

Re-verified: `crop-quality.ts:1330-1332` (single `elapsed` clock from `storedYearIndex/storedDay`), `:1414-1418` (`idealMonthlyLoss` from storability), `:1435-1442` (potato cellar multiplier), `:1443-1446` (clamp), `:1447-1457` (structure condition), `:1458` (ventilation) (source-verified).

**Corrected (scope extended):** `rootCellarConditionMultiplier` (`crop-quality.ts:1146-1181`) charges `max(0, temp - 10) * 0.12` for temperatures above 10 C (`:1169`). The documented 13-16 C cure is therefore treated as warm holding and *increases* loss - following the documented cure is worse than holding at 7 C. The missing cure phase is not merely neutral bookkeeping; the current curve actively penalises correct curing.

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

Re-verified: `crop-quality.ts:1447-1457` uses only `rootStructureConditionFactor` (`storage-logistics.ts:216-219`, 1x at condition 100 to 2x at 0); `infrastructure-assets.ts:1189-1194` recognises only `grain_bin`, `silo` and `flower_cooler` failed assets (source-verified).

**Corrected (premise):** a root store has no linked infrastructure asset at all - `build_root_storage` creates a bare `StructureState` (`operations.ts:556-563`) with no `infrastructureAssetId`, and the asset-scoped branch would not recognise a root kind even if one existed. The defect is therefore broader than a missing multiplier: there is no asset linkage and no root asset kind.

**Improved fix:** either (a) extend `failedStorageSpoilageFactor` with a root-store asset kind and link the structure to an infrastructure asset at creation, or (b) apply the failed step directly from `StructureState.condition` in the root decay path (condition <= `STRUCTURE_FAILED_CONDITION_PCT` -> extra step). Prefer (b) for the root path because the structure condition is already the persisted truth the decay multiplier reads.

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

Re-verified: `storage-logistics.ts:194-208` returns `ROOT-STORAGE-${sequence}` after skipping both prefixes (source-verified). Fix valid.

## Enhancement pass summary

Dispositions (all source-verified; no runtime probe):

- RC-01: Confirmed - `operations.ts:496-504`.
- RC-03: Corrected - scope extended: the 13-16 C cure band is penalised as warm holding (`crop-quality.ts:1169`); severity stays Medium.
- RC-04: Corrected - premise fixed: no linked infrastructure asset exists and no root asset kind is recognised (`operations.ts:556-563`; `infrastructure-assets.ts:1189-1194`); improved fix added; severity stays Medium.
- RC-05: Confirmed - `storage-logistics.ts:194-208`.
- Invalidated: 0. New: 0.
- Report hygiene: RC-02 is absent from this revision's numbering (README says Medium 3 / Low 1, which matches the four present sections only if RC-02 was merged or dropped); renumber or restore it in the next revision.
