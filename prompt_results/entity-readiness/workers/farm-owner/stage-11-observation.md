# Stage 11 — Observation, status and the next enabling tool (owner)

Scope: verify `buildObservation`/`runTick` disclose owner capacity, hours, fatigue, injury, span and blocked work, with specific alerts and no hidden recovery state. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner readout | `buildObservation` (`observe.ts:3084-3104`) | source-verified | status, unavailable, laborFactor, coverageHint, recovery guidance, blockedCapabilities, hours |
| Injury disclosure | `ownerStatusPayload` (`wellbeing-system.ts:434-492`) | source-verified | condition, recoveryDaysRemaining, capacityMultiplier, severity, cause |
| Terminal disclosure | `get_owner_status` (`tools/registry/observe.ts:1584-1597`) | source-verified | no lifecycle input (OWN-02) |
| Span / blocked work | `get_org_chart`, `get_task_queue` | source-verified | reports and queued work visible |
| Next enabling tool | alerts/notices in `observe-alerts.ts` | source-verified | names `hire_worker`, `rest_until_fit`, `verify_task` |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_owner_status`, `get_org_chart`, `get_task_queue`, `get_observation` |
| Registration / availability | observe/delegation registries, read-only |
| Handler | handlers project persisted state |
| Engine mutation | none (observation is a projection) |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation; owner seams persist |
| Observation / alert | `ownerStatusPayload` condition fit/recovering/unavailable; alert names the closed gate |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-02 (Medium, dedicated status tool omits lifecycle), OWN-06 (Low, private helper citation). See `findings-and-fixes.md`.

## Regression scenarios

- Positive (after fix): `get_owner_status` on a retired owner reports terminal status with flag.
- Negative: ill owner reports `recovering` with recovery days, never terminal.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-02`, `OWN-06`. No runtime provider or full suite was run.
