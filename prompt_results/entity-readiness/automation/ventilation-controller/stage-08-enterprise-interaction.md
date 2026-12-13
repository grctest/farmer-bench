# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The health delta is consumed downstream; the frost/thermal interaction is missing.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728) |
| Named downstream read | Pass | source-verified | `healthPct` feeds `src/farmbench/engine/livestock-tick.ts` condition/mortality/production (390-410, 1730, 1748) and observation |
| Thermal-stress interaction | **Fail** | source-verified | `autoVentilation` reads no `thermallyStressed` value; thermal stress is computed inside the livestock tick (`livestock-tick.ts:502,585,705`) and never feeds the controller |
| Range herds excluded | Pass | source-verified | `herd.housing !== 'range'` (`automation-effects.ts:373-377`) |
| Failure not silent | Partial | source-verified | no note when no confined herd needs health |

## Trace

Night: controller -> +0.5 health on confined herds below 100 -> livestock tick later the same Night applies thermal stress, condition and production from the updated health. The controller neither prevents nor responds to thermal stress or frost; it is a flat health drip.

## Defect

VC-M1 (stage 3/5) is the material one. Add a no-op note when no herd qualifies (VC-L2).
