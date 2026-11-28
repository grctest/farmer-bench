# Stage 2 — Stop rules

**Verdict: works.** Rain or wind genuinely trips a ticket-specific stop cutoff. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects stop rules to be enforced, not advisory.

**Current source trace.**
- `spray-ticket-terms.ts#sprayStopBreach` (241-258): reads `effectData.stopRule`; `windKph > windKphMax` pushes `'wind'`, `precipMm > rainRisk` pushes `'rain'`; no rule → `{breached:false,reasons:[]}`.
- `#weatherForSprayStop` (226-238) supplies field-local wind and precipitation from the seeded day/field weather.
- The `stopRule` lives in the work order's `effectData` and `completeSprayWorkOrder` reads it back at completion (`crop-operations.ts:855-870`).

**Runtime probe.** Wind 20 > 10 → breached with `['wind']`; wind 5, no rain → clean. Rain-only breach follows the same path at `:254-256`. **[runtime-probed]**

**What works / gaps.** Rule comparison is real and field-specific. Gap: the check runs at **completion**, so there is no tool call an agent can make to halt mid-job; the only preventive action is delaying creation/completion until weather is safe (stage 5). **[source-verified]**

**Fix (Medium).** Add `pause_spray`/`resume_spray` actions that record a weather pause on the work order and recheck the cutoff before completion.
