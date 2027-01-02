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

## Implementation status (2026-01-02)

All five findings were implemented against the current source and verified by focused regressions. Evidence is runtime test output (not a fixed-seed 365-day dispatcher probe).

| Id | Severity | Status |
|---|---|---|
| F-01 | Medium | Implemented and verified |
| F-02 | Medium | Implemented and verified |
| F-03 | Low | Implemented and verified |
| F-04 | Low | Implemented and verified |
| F-05 | Low | Implemented and verified (legacy constants already removed; guarded by tests) |

### F-01 (Medium) — Mower settings are now writable and drive the quality debit

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/calibration.ts`: added `MOWER_CUTTING_HEIGHT_BOUNDS_MM` and `MOWER_WINDROW_WIDTH_BOUNDS_M`.
  - `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`): accepts `cuttingHeightMm` / `cutting_height_mm`, `conditionerEngaged` / `conditioner_engaged`, `windrowWidthM` / `windrow_width_m`; rejects them for non-mower kinds (VALIDATION_ERROR) and out-of-physical-bounds values; merges and stamps `machine.mowerSettings`; echoes `mowerSettings` in the response; description updated.
  - `src/farmbench/tools/input-schema-fallbacks.ts`: added the six mower-setting spellings to `TOOL_ARG_KEYS_BY_NAME.calibrate_equipment` so the closed provider schema admits them.
  - `src/farmbench/tools/registry/machinery.ts` (`get_machinery_status`): publishes `mowerSettings` and `mowerCutQualityLossPct` per machine.
  - `src/farmbench/tools/registry-work-order-forage.ts` (`manage_forage` schedule): pre-cut `mowerSetup` disclosure block (settings, computed quality loss, tolerance flag, `enablingTool: 'calibrate_equipment'`).
- **Test evidence:** `tests/unit/entity-readiness/equipment-forage-cutter.test.ts` — `F-01 mower settings are writable and drive the forage-quality debit` (4 tests): positive round-trip through `calibrate_equipment` and `get_machinery_status`; positive Night pass debit (`windrow.qualityPct` 90 → 84 and `MOWER_UNCALIBRATED`); negative in-tolerance setting leaves quality at 90 and emits no notice; negative out-of-bounds value refused `VALIDATION_ERROR` with no state change.
- **Intentional behaviour change:** an out-of-tolerance mower setup entered via `calibrate_equipment` now lowers windrow quality at mow settlement, and the mow schedule discloses the projected debit before the cut.

### F-02 (Medium) — Storage capacity now gates mow and rake orders

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/forage.ts`: added `forageProjectedMowBaleKg` and `forageProjectedWindrowBaleKg` (same `acresToHectares × cutYieldKgHa × 0.85` basis as `baleForage`).
  - `src/farmbench/tools/registry-work-order-forage.ts` (`manage_forage` schedule): `mow_forage`/`rake_forage` now compare the projected bale mass against `storageCapacityAvailable(occupiedKg, FORAGE_STORAGE_CAPACITY_KG[storageId])` and refuse `STORAGE_FULL` with `projectedKg`, `availableKg`, `nextStorage` or `enablingTool: 'manage_forage'` (`action: 'sell_forage'`) before creating a work order.
  - `src/farmbench/tools/registry/storage.ts` (`storageIntakeRuleReadout`): reports `blocksMowing: true`, `blocksRaking: true` and a dynamic `blockedByStorage` (true when every forage store is at capacity).
- **Test evidence:** `equipment-forage-cutter.test.ts` — `F-02 storage capacity gates mow and rake scheduling` (3 tests): full barn refuses mow with no work order; full barn refuses rake; headroom accepts mow. `tests/unit/tools/enh-storage-intake-assumptions.test.ts` (6 pass) updated to the new contract.
- **Intentional behaviour change:** a mow/rake order against a full store is refused at scheduling with `STORAGE_FULL` instead of only failing at baling. `forageCutBlockReason` itself remains storage-agnostic (engine seam has no storage id).

### F-03 (Low) — Delivered mower is stamped `mower`, not `combine`

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/machinery.ts`: `deliveredCalibrationDays` / `kitCalibrationDays` accept the catalog `equipmentKind`; the `harvest → combine` capability mapping is skipped for `kind: 'mower'`, and both `buy_machine` and `lease_machine` pass the catalog kind.
- **Test evidence:** `equipment-forage-cutter.test.ts` — `F-03 a delivered mower is stamped mower, not combine` (2 tests): after `buy_machine { equipmentId: 'forage_cutter' }` the machine carries `calibrationDays.mower` and no `combine`; the `mower` status row is not overdue on day 0, and is overdue after the 365-day interval.
- **Intentional behaviour change:** a freshly delivered mower reads calibrated for its `mower` routine and no longer carries a spurious `combine` stamp.

### F-04 (Low) — Activation accepts a mower as a scoped harvest implement

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry-work-order-activation.ts#harvestImplementCoversCrop`: accepts `kind === 'mower'` (now matches the scheduler authority).
  - `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`: the bound scoped harvest implement (header/lifter/mower) now satisfies the harvest capability gate (`harvestHeaderCapable`), and the effective-implement scope check covers `kind === 'mower'`.
- **Test evidence:** `equipment-forage-cutter.test.ts` — `F-04 the activation gate accepts a mower as a scoped harvest implement` (2 tests): `activate_work_order` harvest on alfalfa with `headerId: 'forage_cutter'` returns OK; corn with the cutter still returns `IMPLEMENT_INCOMPATIBLE`.
- **Intentional behaviour change:** a forage cutter bound as `headerId` on a tractor can activate a scoped alfalfa/cover_mix harvest order; out-of-scope crops stay refused.

### F-05 (Low) — Legacy auction constants removed; live hammer is the shared appraisal

- **Status:** Implemented and verified (constants already absent in the current tree; guarded by tests).
- **Files / symbols changed:** none needed in `src/farmbench/engine/machinery.ts` — `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` and `AUCTION_HOURS_SCALE` are no longer exported; the live hammer reads `appraisalResaleCents`. Added a regression test only.
- **Test evidence:** `equipment-forage-cutter.test.ts` — `F-05 auction value uses the shared appraisal authority` (2 tests): hammer noise stays within ±10% of the appraisal basis and never exceeds the `0.75 × 1.10` ceiling; a 1000 h machine realises below book. Existing tests in `equipment-baler-hay-equipment.test.ts` and `equipment-field-cultivator-15ft.test.ts` already assert the three legacy names are absent.
- **Intentional behaviour change:** none.

### Cross-cutting verification

- Focused commands run (see `verification.md`): the new F-01…F-05 regression suite passes (13/13), the storage-intake test file passes (6/6).
- The full `equipment-forage-cutter.test.ts` file has 26 pass / 2 pre-existing fails (`FC-05 cover_mix…` and `FC-09 … combine rotor loss`) caused by unrelated concurrent changes to the opening field stand/combine-loss path in the dirty working tree, not by F-01…F-05.
