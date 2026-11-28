# Stage 5 — Effect on persisted state (`grain_dryer_controller`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: autoGrainDrying moves wet lots toward `grainMoistureBandsForCrop(crop).safeMaxPct ?? AUTO_ | automation-effects.ts#autoGrainDrying (lines 382-503) | source-verified | pass |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | n/a | n/a |

## Complete trace

- **Effect:** autoGrainDrying moves wet lots toward `grainMoistureBandsForCrop(crop).safeMaxPct ?? AUTO_DRYER_TARGET_MOISTURE_PCT = 15`, bounded by `planDryerBatch`, `MAX_DRYER_BUSHELS_PER_CALL` and the night window; fuel via `dryerBatchFuelGallons` and `fuelDeliveryCostCents`, charged to utilities/cash, with `clearWetClockIfDry`. No invented per-night rate or per-point fee. [source-verified]
- **Symbol:** automation-effects.ts#autoGrainDrying (lines 382-503); note code `AUTOMATION_GRAIN_DRIED / AUTOMATION_NO_DRYER_FUEL / AUTOMATION_NO_CASH`. [source-verified]
- **Persisted delta:** `lot.moisturePct` and the wet clock are persisted; grade/settlement readers consume the dried lot and the fuel bill is posted once. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Work gate:** the effect refuses to run when its target seam is absent (no feed / no pivot / no wet lot / no layers) and either idles or emits a no-op note. [source-verified]

## Findings on this stage

**D-F1 — [Low] Dryer capacity and fuel rate fall back to provisional constants without a dryer seam**

**Evidence (source-verified).** `automation-effects.ts#autoGrainDrying` (lines 388-393) uses `state.dryer?.capacityBuPerHour ?? PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` and `state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT`. A controller bought on a farm with no `state.dryer` equipment still dries at the provisional rate, so the advertised capability is not tied to a persisted dryer.

**Exact fix.** Gate the drying effect on a registered `state.dryer` (or a dryer infrastructure/equipment asset) and emit a specific enabling-tool notice when absent, instead of silently using provisional values.

**Regression — positive.** With a registered dryer, the controller dries at the persisted capacity and fuel rate.

**Regression — negative.** With no dryer seam, the effect returns `AUTOMATION_NO_DRYER` (new code), moisture and cash unchanged, and names the enabling tool.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
