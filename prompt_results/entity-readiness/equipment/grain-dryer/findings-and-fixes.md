# Findings and fixes - The grain-dryer operator (grain_dryer)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| GD-ASSET-DEAD | High | Historical, not re-verified | The dryer fixed asset cannot be acquired, sold or valued |
| GD-NO-WEAR | Medium | Historical, not re-verified | No dryer wear, breakdown or service caller |
| GD-NO-REPAIR | Medium | Historical, not re-verified | No public repair/service and no weather or flood exposure for the dryer |

## GD-ASSET-DEAD - The dryer fixed asset cannot be acquired, sold or valued

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** The dryer exists as state but has no purchase, disposal or NAV path, so its capital cost and residual value never enter the agent's economics.

**Evidence.** Prompt note records GD-06 as High; disposal helpers `src/farmbench/engine/machinery.ts#dryerAuctionSettlement` and `#withDryerDisposed` exist, but no registry entry was verified to call them. Not re-probed.

**Fix.** `src/farmbench/tools/registry/storage.ts#storageToolEntries`

**Regression scenarios.**

- Positive: Buying and selling a dryer posts cash and NAV once, and a disposed dryer disappears from scoring.
- Negative: A run without a dryer is unchanged by the fix.

## GD-NO-WEAR - No dryer wear, breakdown or service caller

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Dryer running hours do not reduce a condition or trigger a breakdown, so a dryer never removes drying capacity.

**Evidence.** Prompt note records GD-05; condition would live beside `DryerAssetState` in `src/farmbench/engine/drying.ts`. Not re-probed.

**Fix.** `src/farmbench/engine/drying.ts#dryGrainLot`

**Regression scenarios.**

- Positive: A long drying season raises wear and a failed dryer leaves the wet lot on its holding clock with an alert.
- Negative: A single batch does not break a new dryer.

## GD-NO-REPAIR - No public repair/service and no weather or flood exposure for the dryer

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The dryer is not reachable through the repair tools and takes no storm or flood damage, so there is no recovery loop for it.

**Evidence.** Prompt note records GD-07; repair is `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` and weather damage is `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`

**Regression scenarios.**

- Positive: A storm damages the dryer, the damage is observable, and a repair restores it once.
- Negative: A protected dryer takes no damage.

Back to the [pack index](README.md).
