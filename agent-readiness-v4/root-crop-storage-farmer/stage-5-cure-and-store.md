# Stage 5 — Cure and store (v4)

## Intended behavior

`prompts/24-root-crop-storage-farmer.md` §3.5 asks for `store_root_crop` with catalog curing/storability data, `manage_storage`, bin prep/spoilage and `advanceStoredCropQuality`.

## Current state

**Works (source-verified, runtime not re-probed).** `store_root_crop` rejects weight-unit mismatches with `INVALID_ROOT_UNIT` and `enablingTool: 'build_root_storage'` (`src/farmbench/tools/registry/storage.ts:1341-1351`), auto-provisions a `ROOT-STORE-*` structure in the lot's own unit (`:1380-1419`), checks capacity, and returns curing/storability/handling notes and delivery slots (`:1461-1482`). Shrink writes safe-integer quantities (`src/farmbench/engine/crop-quality.ts:442-451`; RC1) and regrades on decay (RC8).

**V3-1 now FIXED.** The store mutation preserves the harvest-set `storedYearIndex`/`storedDay` (`storage.ts:1441-1454`) rather than stamping the current clock, so a lot stored 96 days after harvest continues to decay instead of freezing its shrink. Source-verified, runtime not re-probed.

**Broken/missing.** No functional blocker remains. Bin-prep/mixing spoilage stays grain/`bu`-shaped (RC8b) — an advisory residual.

## Fix

Only the RC8b bin-spoilage extension if desired; preserve the decay-clock fix.

## Verdict

Cure/store is the stage that improved most since v3: units, capacity and decay continuity are all correct.
