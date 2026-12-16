# Findings and fixes - grain dryer controller (grain_dryer_controller)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| DC-PROVISIONAL-FALLBACK | Low | Historical, not re-verified | Capacity/fuel rate falls back to provisional constants when the dryer asset is absent |
| DC-WORNOUT-MAP | Low | Historical, not re-verified | Worn-out notice-code map points at buy_automation |

## DC-PROVISIONAL-FALLBACK - Capacity/fuel rate falls back to provisional constants when the dryer asset is absent

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** With no `state.dryer`, batch planning uses the provisional 500 bu/h and 0.02 gal/bu/point rather than the persisted calibrated asset values.

**Evidence.** Prompt note records D-F1 at Low; batch planning is `src/farmbench/engine/drying.ts#planDryerBatch`. Not re-probed.

**Fix.** `src/farmbench/engine/drying.ts#planDryerBatch`

**Regression scenarios.**

- Positive: An absent dryer produces a specific refusal instead of silently using provisional numbers, and a present one uses its persisted capacity.
- Negative: A run with a dryer's published values is unchanged.

## DC-WORNOUT-MAP - Worn-out notice-code map points at buy_automation

**Severity:** Low  
**Status:** Historical, not re-verified

**Claim.** The `AUTOMATION_ASSET_WORN_OUT` notice still maps to `buy_automation` even though servicing is the correct recovery, so the hint can mislead the agent into buying a replacement.

**Evidence.** Prompt note asks to verify before re-reporting; the enabling-tool mapping is in `src/farmbench/engine/automation-assets.ts#automationServiceObservation`. Not re-probed.

**Fix.** `src/farmbench/engine/automation-assets.ts#automationServiceObservation`

**Regression scenarios.**

- Positive: The worn-out notice names `service_automation`, and following it restores the asset.
- Negative: A healthy asset emits no worn-out notice.

Back to the [pack index](README.md).
