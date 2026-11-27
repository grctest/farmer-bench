# Stage 7 — Action

**Claim under test:** can the agent act on a critical alert through a real tool and settle it?

**Source-verified.** `observe-views.ts#buildObservationTail` lines 2916–2927 synthesise `enablingTool` for alerts whose producer omitted one, using `salesAlertEnablingTool`, `requires`, or a `call <tool>` message regex. This works for feeds that name tools in their messages (e.g. incident playbooks, notices). But `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 returns only `{id, kind, message, severity}` — **no `requires` and no `enablingTool`** — and its message text is `[TYPE] ... Cause: ...` with no `call <tool>` phrase, so the inference at line 2919–2923 yields `undefined`.

**Runtime-probed.** In the realism-style state, the observed `ZONE_STRESS_ALERT:F-001:Z1` and `PEN_HEALTH_ALERT:H-001:C1` entries had `severity: 'high'` but **no `enablingTool` and no `requires`** key. The `WITHDRAWAL_ACTIVE` cause text says "select clean animalIds explicitly to sell" but no tool is named. No dispatcher action was executed, so settlement is source-verified only.

**Verdict:** FAIL for the late-domain critical seam — the alert is visible and correctly ranked but advisory-only. Finding F1 (High).
