# Stage 7 — Action

**Claim under test:** can the agent act on a zone alert through a real tool and settle it?

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 emits no `enablingTool` and no `requires`. The fan-in inference at `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2916–2927 relies on `salesAlertEnablingTool`, `requires`, or a `/call ([a-z][a-z0-9_]*)/` match in the message; zone messages contain none of these, so `enablingTool` stays undefined. The cause-chain text does describe next steps ("isolate + treat per head", "select clean animalIds explicitly to sell") but those are prose, not tool names. Registered domain tools (scouting/treatment, herd work) exist, but readiness/zone alerts do not point to them.

**Runtime-probed.** `--seed 1` realism-style observation: `ZONE_STRESS_ALERT:F-001:Z1` and `PEN_HEALTH_ALERT:H-001:C1` had `severity:'high'` but no `enablingTool` key. No settlement action was invoked.

**Verdict:** FAIL — zone alerts are advisory-only. Finding F1 (High).
