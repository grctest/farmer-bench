# Stage 7 — Action

**Claim under test:** after an early wake, can the agent resolve the alert through a real tool and settle it?

**Source-verified.** The wake path records ids and a `critical_alert` reason (`src/farmbench/runner/phase-controller.ts#SleepWakeReason` lines 42–45; `phase-advance.ts` lines 290/332). But the *alerts themselves* are not actionable: `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 emits no `enablingTool`/`requires`, and the fan-in's inference (`src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2916–2927) cannot derive one from the message. The observation therefore lists a critical zone/pen alert with no next tool. Domain tools do exist elsewhere (e.g. scouting/treatment and herd work are registered), but readiness does not point to them.

**Runtime-probed.** Realism-style `--seed 1` observation: `ZONE_STRESS_ALERT:F-001:Z1` and `PEN_HEALTH_ALERT:H-001:C1` had `severity:'high'` but no `enablingTool`. No resolution action was invoked; settlement is **source-verified only**.

**Verdict:** FAIL — early wake can happen, but the woken agent is given no tool pointer for the cause. Finding F1 (High).
