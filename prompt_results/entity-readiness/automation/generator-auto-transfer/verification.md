# Verification - generator auto transfer

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 2,800,000c / 160,000c / generation 20 kW / fuel 200 L / powerKw 0 / rule `security` (`src/farmbench/engine/automation-profiles.ts`).
- `applyAutomationEffect` case `generator_auto_transfer` returns a notice only (`automation-effects.ts` ~599-610), explicitly stating no state change and pointing at purchase-installed capacity/fuel.
- `buyAutomationAsset` calls `installGenerator` where applicable (`automation-assets.ts`).
- `automationLoadWithinBackup` uses `power.generatorKw` when the grid is down; `powerAvailable` gates Night automation.
- `lowGeneratorReserveAlert` has live callers in `operations.ts`/`observe-views.ts`.

## Not verified

- Any runtime execution, outage sequence or economic outcome (no probe).
- Fuel burn on an outage was taken from the effect notice and power subsystem design, not exercised.
- Asset resale.
