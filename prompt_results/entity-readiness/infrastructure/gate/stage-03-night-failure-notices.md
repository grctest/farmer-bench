# Stage 03 — Night failure and notices (gate)

**Intent.** Night overdue failure risk mutates state and publishes specific notices.

| Gate | Current source | Result |
|---|---|---|
| Caller | `automation.ts#runNightAutomations` line 385 -> `advanceInfrastructureNight` | Pass |
| Risk | `infrastructure-assets.ts` 1402-1429: `min(0.9, ((100-c)/100)*0.2 + overdue*0.002)`, seed stream `infrastructure-night:<year>:<id>` | Pass |
| State change | `failed`+date stamps, `conditionPct = max(0,c-15)`, service derates | Pass |
| Notices | `INFRASTRUCTURE_FAILED` (with ids + enabling tool), `INFRASTRUCTURE_FAILED_GATE`, `INFRASTRUCTURE_INSPECTION_DUE` | Pass/F-04 |
| Observation | `noticeEnablingTool` maps only `INFRASTRUCTURE_FAILED` | F-04 |
| NAV | `failed` moves the single NAV bucket once | Pass |

**Evidence matrix:** Night caller [source-verified Pass]; formula + 15 loss [source-verified Pass]; notice codes 1457-1494 [source-verified Pass]; enablement map gap (observe-alerts.ts 2214-2315) [source-verified F-04].

**Findings:** F-04 (Medium). No silent failure: the failing draw mutates condition and stamps failure. **Regression:** + overdue uninspected gate fails at Night, loses 15, offers repair; - inspected/pre-due asset skipped; no double stamp.
