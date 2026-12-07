# Verification - grain dryer controller

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 900,000c / 70,000c / 8 kW / 0.5 h saved / 0.25 h hands / min 60 acres / rule `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts`).
- `autoGrainDrying` (`automation-effects.ts:429-558`): per-lot target from `grainMoistureBandsForCrop` with a 15% fallback; `planDryerBatch` with capacity x Night hours; `dryerBatchFuelGallons`; fuel-tank and cash refusals; inventory moisture reduction; `clearWetClockIfDry`; balanced `utilities`/`cash` ledger posting.
- `planDryerBatch` (`src/farmbench/engine/drying.ts:713`) validates and consumes `fuelLitresPerBu` (734, 766, 801).
- The storage path's fallback is `dryerProvisionalFuelLitresPerBu()` (`infrastructure-assets.ts:2448-2449`), while the automation path falls back to the gallons constant (`automation-effects.ts:451-452`) - the unit mismatch.
- Shared purchase gates, Night advisory/power, wear/service, load and observation.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
