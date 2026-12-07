# Stage 3 - Night execution and the advisory trap

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Execution | `runNightAutomations` runs the timer branch when the field exists and moisture is below threshold (`src/farmbench/engine/automation.ts`) | source-verified |
| Above threshold | `{applied:false, reason:'above_threshold'}`, no order created | source-verified |
| No asset | the timer branch is the special case that can create the order without an asset; activation still needs a controller and operator | source-verified |
| Advisory trap | tuning-only rule with no pivot reports `AUTOMATION_NO_PIVOT`; a rule with no field reports `field_missing` | source-verified |
| Already scheduled | `already_scheduled` prevents duplicate open orders | source-verified |

## Findings

None new. The timer is not advisory-only: it creates a real work order with an mm effect.
