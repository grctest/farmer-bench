# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-27-forage-cutter.md`.
Method: static source verification. Evidence class `source-verified` only — runtime behaviour was not re-probed.

| Id | Severity | Finding | Evidence class |
|---|---|---|---|
| F-01 | Medium | Mower cutting-height/conditioner/windrow settings are never writable, so the mower calibration quality debit is always 0 | source-verified |
| F-02 | Medium | Full forage storage does not block the `mow_forage`/`rake_forage` order; only bale intake refuses | source-verified |
| F-03 | Low | New `forage_cutter` gets a `combine` calibration stamp and no `mower` stamp (`deliveredCalibrationDays`) | source-verified |
| F-04 | Low | Two `harvestImplementCoversCrop` helpers disagree: activation rejects a `mower` passed as `headerId` | source-verified |
| F-05 | Low | Legacy auction age constants (4%/yr, 0.4 floor) are exported but unused; live hammer uses the shared 5%/yr appraisal | source-verified |

## F-01 (Medium) — Mower settings are never written

- **Where:** `src/farmbench/engine/calibration.ts#MowerSettings` / `#mowerCutQualityLossPct`, read by `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`order.operation === 'mow_forage' && overdue('mower')`).
- **Why it is a defect:** grep for `mowerSettings` across `src/` finds only the type declaration and the single read in `applyCalibrationConsequences`. No tool (`calibrate_equipment`, `configure_machine`) and no engine path writes `machine.mowerSettings`, and `deliveredCalibrationDays` does not stamp it. With the default `{}` settings, `mowerCutQualityLossPct({})` returns 0, so the `MOWER_UNCALIBRATED` notice fires but `windrow.qualityPct` is never reduced and no cutting-height/conditioner/windrow configuration is reachable by an agent.
- **Fix:** add a closed-schema setup path for mowers, e.g. extend `calibrate_equipment` in `src/farmbench/tools/registry/machinery-logistics.ts` to accept `cuttingHeightMm`, `conditionerEngaged`, `windrowWidthM` (validated against `MOWER_CUTTING_HEIGHT_TARGET_MM`/`MOWER_CUTTING_HEIGHT_TOLERANCE_MM`), stamp `machine.mowerSettings` on the calibration record, and expose the current settings in `get_machinery_status`. In `machinery-system.ts#applyCalibrationConsequences`, disclose the out-of-tolerance setting before the cut (e.g. on order activation) in addition to the post-cut quality debit.
- **Positive regression:** `calibrate_equipment { machineId, kind: 'mower', cuttingHeightMm: 120 }` stamps `mowerSettings`; a subsequent `mow_forage` completion reduces `windrow.qualityPct` by the computed loss and emits `MOWER_UNCALIBRATED`.
- **Negative regression:** `cuttingHeightMm: 80` (inside 70 ± 20) and `conditionerEngaged: true` → `mowerCutQualityLossPct` = 0, windrow quality unchanged.

## F-02 (Medium) — Storage capacity does not gate mow/rake

- **Where:** `src/farmbench/engine/forage.ts#forageCutBlockReason` and `src/farmbench/tools/registry-work-order-forage.ts` (`manage_forage` `schedule` for `mow_forage`/`rake_forage`); capacity is only checked in `forage.ts#baleForage` (`STORAGE_FULL`).
- **Why it is a defect:** the prompt requires a full store to block the order with a next step. Currently an agent can commit a mow order against a full barn and only learns of the capacity problem at bailing, leaving a windrow that must be salvaged or sold.
- **Fix:** in `manage_forage` `schedule` (or `forageCutBlockReason`), compute the projected bale quantity (same `acresToHectares(cutAcres) × cutYieldKgHa × 0.85` formula) and compare with `storageCapacityAvailable(occupiedKgFor(storageId), FORAGE_STORAGE_CAPACITY_KG[storageId])`. On shortfall return `code: 'STORAGE_FULL'` with `nextStorage` (or `enablingTool: manage_forage`, `action: 'sell_forage'`) before creating the order.
- **Positive regression:** fill `FORAGE_STORAGE_CAPACITY_KG.barn`, schedule `mow_forage` for an alfalfa field with `< projectedKg` headroom → order refused `STORAGE_FULL`, no work order created.
- **Negative regression:** clear headroom → order accepted and completes, windrow created.

## F-03 (Low) — New mower receives a `combine` calibration stamp

- **Where:** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (maps `harvest → combine`); `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (`mower → ['mower','tyres']`).
- **Why it is a defect:** a purchased `forage_cutter` declares capability `harvest`, so it is stamped with `combine` calibration (not an applicable kind) and never with `mower`. Its `mower` calibration therefore reads overdue from day 0 and the first mow always emits `MOWER_UNCALIBRATED`.
- **Fix:** resolve the delivery stamp from the catalog `kind` (mower → `mower`, combine → `combine`, etc.) rather than the `harvest` capability alone, so a new mower is stamped `mower` and not `combine`.
- **Positive regression:** after `buy_machine { equipmentId: 'forage_cutter' }`, `get_machinery_status` calibration rows for the machine do not include `overdue: true` for `mower` on day 0.
- **Negative regression:** after 365 days without recalibration, `mower` shows `overdue: true`.

## F-04 (Low) — Divergent `harvestImplementCoversCrop` helpers

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts#harvestImplementCoversCrop` (accepts `header`, `specialist`, `mower`) vs `src/farmbench/tools/registry-work-order-activation.ts#harvestImplementCoversCrop` (accepts only `header`, `specialist`).
- **Why it is a defect:** a `harvest` order that passes a `forage_cutter` as `headerId` (the natural field name for a harvest implement) is refused with `IMPLEMENT_INCOMPATIBLE` ("not a header"), even though the mower carries the `harvest` capability and `crop_scope: [alfalfa, cover_mix]`; the same implement works when mounted as an attachment. The two helpers share a name and disagree.
- **Fix:** make the activation helper match the capability helper (accept `kind === 'mower'` when it publishes `harvest` and the crop is in scope), or add an explicit refusal `data.enablingTool: 'configure_machine'` naming the attachment mount so the agent can recover.
- **Positive regression:** `harvest` order for alfalfa with `headerId: 'forage_cutter'` (or as attachment) activates instead of failing.
- **Negative regression:** `harvest` order for corn with `forage_cutter` still fails `CROP_SCOPE_MISMATCH`/`IMPLEMENT_INCOMPATIBLE`.

## F-05 (Low) — Dead legacy auction constants vs prompt wording

- **Where:** `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4), `#AUCTION_HOURS_SCALE` (4000) — exported and documented as legacy/unused; live `#auctionRealisedGrossCents` calls `#appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts`: aging `min(0.4, age×0.05)`, wear `min(0.6, hours/5000)`, 25% haircut).
- **Why it is a defect:** the prompt asks to verify the 4%/year and 0.4 floor, and those constants still exist as exported names but no longer drive the hammer, creating a misleading surface.
- **Fix:** delete or explicitly deprecate the unused constants in `src/farmbench/engine/machinery.ts` and state in `lat.md/events-markets.md`/`lat.md/machinery-labor.md` that auction value uses `appraisalResaleCents`.
- **Positive regression:** `auctionRealisedGrossCents` for a 1000 h, 2-year-old machine equals `appraisalResaleCents` × (1 ± 0.10) and never exceeds the persisted NAV × 1.1 ceiling.
- **Negative regression:** a freshly acquired machine at condition 100 / 0 h realises at most full condition value × 0.75 × 1.10.

## Cross-cutting verification

- All five findings are `source-verified`. No runtime probe was executed, so runtime success/failure for the above fixes remains unverified.
- Positive/negative regressions belong in the existing engine test suite (new cases, not modifications of unrelated tests).
