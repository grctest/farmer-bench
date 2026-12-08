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

## Enhancement pass

Re-verified in this pass (source-verified, no runtime probe; fixed setup if one were authorised: seed 42, current ruleset, "standard diversified farm", 365 days):

- Profile and install: `src/farmbench/engine/automation-profiles.ts:148-160`; `automation-assets.ts:146-239` (`installGenerator` at 231-236).
- Power gates: `src/farmbench/engine/power-system.ts:84-108,132-152,215-224,313-335,342-415,456-500,776-799`.
- Notice-only effect: `src/farmbench/engine/automation-effects.ts:599-609`; wear only on a carried outage (`automation.ts:201-217`).
- Observation: `tools/registry/operations.ts:733-779,822-894`; `engine/observe-views.ts:3391,3431`.
- Resale: `tools/registry/operations.ts:685-705` -> `automation-assets.ts#sellAutomationAsset` 505-572; the power-clearing block is 538-547 (GN-N2). Infrastructure generator registration also calls `installGenerator` (`tools/registry/infrastructure.ts:180-183`).

Queries used: `installGenerator`, `generatorKw`, `sellAutomationAsset`, `generatorUsable`, `lowGeneratorReserveAlert`, plus direct reads of the files above.

Could not re-verify: an actual outage sequence, fuel burn, and the economic result (no dispatcher probe authorised).

Evidence-class summary: the new GN-N2 finding is source-verified; no claim in this pass is runtime-probed or committed-artifact.
