# Stage 4 — Automation skip

Do standing rules genuinely skip when the grid is down
(`runNightAutomations`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `runNightAutomations` (`src/farmbench/engine/automation.ts:492`) |
| Reachable | Yes | Called by the scheduler (`scheduler/index.ts:2102`) |
| Executed | Yes | Every Night |
| Effective | Yes | Rules and assets refuse when `!powerAvailable` |
| Observable | Yes | Execution log reason `power_unavailable`; `POWER_UNAVAILABLE` notice |
| Settled | Yes | Persisted `lastAutomationNight` |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- Irrigation timer: explicit `!powerAvailable` branch with notice
  `IRRIGATION_POWER_UNAVAILABLE`, then `continue` (`automation.ts:580-606`).
- Other rules: `!powerAvailable || !automationLoadWithinBackup` → skip with
  reason `power_unavailable` and a `POWER_UNAVAILABLE` notice
  (`automation.ts:704-719`).
- Unbound assets: same skip (`automation.ts:758-773`).
- Executions are recorded in `lastAutomationNight` (`automation.ts:798-810`).

## What works

There is no path where an enabled rule executes under a grid-down/no-generator
state; every branch checks power first. This stage is fully functional.
