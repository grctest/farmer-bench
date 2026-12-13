# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with finding **WEED-01** (cultivation does not move herbicide-resistance state).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Seedbank mutation | `src/farmbench/engine/crop-operations.ts:1802-1816`: `mechanicalSeedbankAfter(seedbank, decision.efficacy × timing.efficacyFactor × efficacyShare, failed)`; a failed decision raises the seedbank (`application-constraints.ts#mechanicalSeedbankAfter`, `:1079-1094`). |
| Tool ladder | `#weedToolDecision` (`application-constraints.ts:911-975`): weeder small 1.0, medium 0.55; hoe medium 1.0; large refused; hoe on broadcast refused. |
| Timing / injury | `#weedPassTimingOutcome` (`:1053-1076`): late canopy 0.75, low skill 0.85, injury up to 0.15 booked as `sprayDamage`. |
| Mechanical resistance | `weedResistanceForOrder` (`crop-operations.ts:179-250`): same-mode streak accrual, shared-machine cross-field carrier, persisted as `field.weedResistance`; `efficacyShare = 1 − factor × WEED_RESISTANCE_EFFICACY_SHARE`. |
| Herbicide resistance | `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (`:620`) derives from spray work orders only; mechanical passes neither add to nor decay it. |
| Seedbank reaches yield | `src/farmbench/engine/yield.ts:376` `1 − 0.15 × weedSeedbank`; `agronomy.ts:1032` adds a 0.2 seedbank penalty. |
| Clean field | Activation refuses `WEED_PRESSURE_BELOW_THRESHOLD` with `scout_field` (`registry-work-order-activation.ts:910-921`). |
| Crop-safe window | Hoe path refuses `CANOPY_CLOSED` / `ROW_SPACING_MISMATCH` / `HOE_NON_ROW_CROP` (`registry-work-order-activation.ts:843-900`); the weeder path books efficacy loss and injury instead of refusing. |
| Observation | `observe-views.ts:2948` publishes timing injury; field status publishes the seedbank, multi-season projection and resistance alerts. |
| Persisted state | `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`. |
| Ledger / NAV | No direct cash; yield and stand value change. |
| Evidence class | source-verified. |

## Assessment

The pass is effective: it lowers the persisted seedbank, which feeds both yield this season and future weed stages; a wrong pass raises the seedbank and damages the stand; the clean-field and (for the hoe) canopy/row gates refuse or disclose. Resistance is stamped and shared across fields through an uncleaned machine, and it reduces the weeder's own future efficacy.

The gap is the interaction with chemical resistance. The herbicide-resistance record is derived only from spray orders, so choosing cultivation over spraying avoids new herbicide-resistance accrual but never reduces the existing record. The "resistance treadmill" therefore never turns backwards, and the field's mechanical stamp is not visible to the herbicide decision.

## Gaps

- **WEED-01** (Medium): give `fieldMoaResistance` a rotation/decay credit when a mechanical pass covers the field (or surface the existing resistance beside the weeder stamp).
- Caveat check: the prompt's HOE-01 is stale for activation - `ROW_SPACING_MISMATCH` and `CANOPY_CLOSED` are present at `registry-work-order-activation.ts:865-900`.
