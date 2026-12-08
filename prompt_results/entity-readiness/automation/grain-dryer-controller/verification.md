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

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe authorised; fixed setup, if runtime is ever used: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days).

Re-verified:
- Profile numbers (900,000c / 70,000c / 8 kW / 0.5 h / 0.25 h / 60 acres / `overnight_work_continuation`) at `automation-profiles.ts:125-135`; `MAX_AUTOMATION_ASSETS = 20` at `automation-assets.ts:53`.
- Purchase gates and single equipment/cash posting at `automation-assets.ts:146-239`; duplicate purchase is `ALREADY_INSTALLED` (`:161-168`).
- Wear/service: `useAutomationAsset` -1 at `automation-assets.ts:246-269`; `serviceAutomationAsset` 70,000c to 100 at `:462-503`; `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` at `:575`.
- Observation helpers are live, not test-only: `operations.ts:768-769`, `observe-views.ts:3431`.
- Night advisory/power paths at `automation.ts:682-718`.
- GD-F01 fallback still present at `automation-effects.ts:451-452`; corrected its impact (the charge at `:477-481` does not read `plan.fuelLitres`).
- Stage 9: resale is now live (`operations.ts:685-696`, `automation-assets.ts:505-569`) - the original "resale not traced" was stale.

New issues added (NEW-01..05) from reading `automation-effects.ts:429-563`, `drying.ts:38-73`, `:144-193`, `:450-499`, `:651-806`, `tools/registry/storage.ts:364-436`, `:849-1145`, `automation.ts:492-812`, `automation-assets.ts:313-353`, `automation-profiles.ts:100-146`, `state/types.ts:531-548`, `scoring.ts:221-231`, `:560-665`.

Grep/read queries used: `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`, `dryerProvisionalFuelLitresPerBu`, `fuelLitresPerBu`, `fuelGallonsAvailable`, `autoGrainDrying|grain_dryer_controller`, `automationServiceObservation|automationAssetConditionAlerts|AUTOMATION_SERVICE_DUE_CONDITION_PCT|MAX_AUTOMATION_ASSETS`, `sellAutomationAsset`, `runNightAutomations|no_execution_seam`, `automationAssets`, `dryerServiceAdjustedBatch`, `set_automation|AUTOMATION_RULE_KINDS`.

Not re-verified: any runtime execution, the 365-day economics, resale proceeds end-to-end through the dispatcher (tool registration read, not invoked).

Evidence-class summary: all enhanced claims source-verified; original claims were source-only; nothing runtime-probed; no committed artifact was used.
