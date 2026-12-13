# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with finding **WEED-01**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Seedbank mutation | `src/farmbench/engine/crop-operations.ts:1802-1816` `mechanicalSeedbankAfter(seedbank, efficacy × timingFactor × efficacyShare, failed)`; failed passes raise it (`application-constraints.ts:1079-1094`). |
| Hoe ladder | `#weedToolDecision` (`application-constraints.ts:911-975`): medium row-crop weeds 1.0; small weeds fall to the 0.7 off-label branch; large weeds refused; broadcast crop refused. |
| Timing / skill | `#weedPassTimingOutcome` (`:1053-1076`): late canopy 0.75 (0.6 with low skill), low skill 0.85, injury up to 0.15 booked as `sprayDamage`. |
| Stage gate | Activation refuses closed canopy and non-row crops (`registry-work-order-activation.ts:843-900`). |
| Mechanical resistance | `weedResistanceForOrder` (`crop-operations.ts:179-250`) stamps `field.weedResistance`, shared-machine carrier, own-efficacy haircut. |
| Herbicide resistance | `agronomy.ts#fieldMoaResistance` (`:620`) derives from spray orders only; hoe passes do not move it. |
| Yield coupling | `src/farmbench/engine/yield.ts:376` `1 − 0.15 × weedSeedbank`; `agronomy.ts:1032` 0.2 seedbank penalty; `sprayDamage` feeds stand health. |
| Observation | Field status seedbank/projection and resistance alerts; `observe-views.ts:2948` timing injury. |
| Persisted state | `field.weedSeedbank`, `field.sprayDamage`, `field.weedResistance`. |
| Ledger / NAV | No direct cash; yield and stand value change. |
| Evidence class | source-verified. |

## Assessment

The hoe is effective and risky in the intended way: it cuts the persisted
seedbank on a good pass, raises it and damages the stand on a bad tool/stage,
and loses efficacy under a closed canopy or a low-skill operator. The broadcast,
closed-canopy and narrow-row cases are refused at activation. The outcome
persists into yield settlement through the seedbank and `sprayDamage` factors.

The gap is the chemical-resistance interaction: skipping a spray avoids new
herbicide-resistance accrual but never reduces the existing record, and the
mechanical stamp is invisible to the herbicide decision.

## Gaps

- **WEED-01** (Medium): add a bounded rotation/decay credit or a combined resistance readout.
- HOE-01 remains partial (stage 3): the row-width test is a 0.3 m floor, not an implement/row match.
