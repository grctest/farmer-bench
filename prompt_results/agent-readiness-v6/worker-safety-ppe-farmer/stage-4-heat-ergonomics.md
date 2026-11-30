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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
