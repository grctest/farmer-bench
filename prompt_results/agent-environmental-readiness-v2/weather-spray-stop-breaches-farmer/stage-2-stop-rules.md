# Stage 2 — Stop rules

**Verdict: Works.** Rain or wind genuinely trips a ticket-specific stop cutoff.

**Design intent.** `lat.md/compliance-trade.md` expects stop rules to be enforced, not advisory.

**Source-verified trace (S).**
- `spray-ticket-terms.ts#sprayStopBreach` (`:241-258`): reads `effectData.stopRule`; `windKph > rule.windKphMax` pushes `'wind'`, `precipMm > rule.rainRisk` pushes `'rain'`; no rule → `{breached:false, reasons:[]}`.
- `#weatherForSprayStop` (`:226-238`) supplies field-local `windKph = windMs*3.6` and `precipMm` from the seeded day/field weather.
- `stopRule` originates from the spray ticket `effectData` and survives scheduling because `crop-operations.ts#completeSprayWorkOrder` reads it back from the order (`:851-870`).

**Runtime probe (R).** As above: wind 20 > 10 → breached with `['wind']`; wind 5, no rain → clean. Rain-only breach follows the same path at `:254-256`.

**What works / gaps.** Rule comparison is real and field-specific. Gap: the check runs at **completion**, so there is no tool call an agent can make to "halt mid-job"; the only preventive action is to delay creating/completing the order until weather is safe (see stage 5).

**Fix.** Expose a `pause_spray` / `resume_spray` action that records a weather pause on the work order and rechecks the cutoff before completion (Medium: `tools/registry/field-work.ts`, `engine/scheduler/work-orders.ts`).
