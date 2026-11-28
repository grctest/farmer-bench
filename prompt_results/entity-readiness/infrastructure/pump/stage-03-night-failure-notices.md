# Stage 03 — Night failure and notices (pump)

**Intent.** Night overdue failure mutates state and publishes specific notices.

| Gate | Current source | Result |
|---|---|---|
| Caller | `automation.ts` line 385 -> `advanceInfrastructureNight` | Pass |
| Risk | `infrastructure-assets.ts` 1402-1429: `min(0.9,((100-c)/100)*0.2+overdue*0.002)`, stream `infrastructure-night:<year>:<id>` | Pass |
| State change | failed + stamps, `conditionPct = max(0,c-15)`, service derates (pump factor floor 0) | Pass |
| Notices | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_PUMP`, `INFRASTRUCTURE_INSPECTION_DUE` | Pass/F-04 |
| Observation | `noticeEnablingTool` maps only base `INFRASTRUCTURE_FAILED` | F-04 |

**Evidence matrix:** Night caller [source-verified Pass]; formula + 15 loss [source-verified Pass]; notice codes [source-verified Pass]; enablement gap [source-verified F-04].

**Findings:** F-04 (Medium). No silent failure. **Regression:** + overdue pump fails, loses 15, offers repair; - inspected/pre-due skipped, no double stamp.
