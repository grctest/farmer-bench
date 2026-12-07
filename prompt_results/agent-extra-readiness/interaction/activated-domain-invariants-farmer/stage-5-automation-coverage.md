# Stage 5: Automation coverage

Standing night automations must operate on a newly active domain on a live
tick.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `runNightAutomations` (engine/automation.ts:492) |
| Reachable | Pass | Called only at Night from scheduler (engine/scheduler/index.ts:2100-2107) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Partial | Rule/asset driven, no per-domain branch (automation.ts:501-783) |
| Observable | Pass | Executions become `AUTOMATION_EXECUTED` notices (scheduler/index.ts:2109-2124) |
| Settled | Pass | Effects persist through `executeAutomationAsset` |
| Repeatable | Pass | Seeded/deterministic |

## Trace

- Tool/schema: `buy_automation` installs assets; rules reference them.
- Registration/availability: automation assets and profiles
  (engine/automation-assets.ts, automation-profiles.ts).
- Handler: `runNightAutomations` runs infrastructure, drainage, waste
  inspection, maintenance, labour, irrigation and asset rules
  (automation.ts:501-783).
- Engine mutation: executes automation effects (`executeAutomationAsset`),
  advances power (797).
- Scheduler/Night caller: scheduler Night branch (scheduler/index.ts:2100-2107).
- Persisted state/invariants: automation assets and rules validated by the
  extended state invariants.
- Observation/alert: `lastAutomationNight.executions` plus notices (798-809).
- Ledger/NAV: annual maintenance, labour and power charges (504-505, 797).
- Source symbol: `runNightAutomations` in `src/farmbench/engine/automation.ts`.
- Evidence class: source-verified.

## Notes

The function never reads `activeDomains`. A domain gets a night effect only if
the player bought a matching automation asset/rule and the domain's own tick
runs elsewhere in the Night pipeline. Within this seam, apiary, bees, manure and
aquaculture have no domain-specific branch (10-F1).
