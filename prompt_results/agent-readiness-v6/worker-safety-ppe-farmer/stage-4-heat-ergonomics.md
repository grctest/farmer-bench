# Stage 4 — Heat and ergonomics — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night caller | Observation / recovery | Evidence class |
|---|---|---|---|---|---|
| `set_worker_schedule`, task assignment, `rest_until_fit` | `tools/registry/labor.ts`, `tools/registry/workforce.ts` | worker fatigue/strain state | `engine/safety-system.ts#heatInjuryFactor/#ergonomicInjuryRate`, `engine/labor-system.ts#rollInjury` | `get_safety_status` names blocks; `rest_worker` enabling tool | source-verified |
| owner exposure | engine | `engine/owner-exposure.ts#ownerExposureHazard` | `engine/labor-system.ts#advanceOwnerWellbeing` (wrapper live at Night) | owner-only execution, consumed state | source-verified |

## Complete trace

Live-temperature heat factors, repetitive-hour/fatigue strain, shift bounds, rest/recovery and blocked capabilities are wired. The prior "owner tick wrapper absent" claim is **RESOLVED**. No stage-4 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
