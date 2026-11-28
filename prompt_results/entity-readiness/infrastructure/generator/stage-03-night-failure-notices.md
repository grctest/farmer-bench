# Stage 03 — Night failure and notices (generator)

**Intent.** Night overdue failure mutates state and publishes notices.

| Gate | Current source | Result |
|---|---|---|
| Caller | `automation.ts` 385 -> `advanceInfrastructureNight` | Pass |
| Risk | `infrastructure-assets.ts` 1402-1429: `min(0.9,((100-c)/100)*0.2+overdue*0.002)` | Pass |
| State change | failed + stamps, `conditionPct-15`, derates; a failed generator also disables backup via the Stage 06 bridge | Pass |
| Notices | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_GENERATOR`, `INFRASTRUCTURE_INSPECTION_DUE` | Pass/F-04 |
| Observation | `noticeEnablingTool` maps base `INFRASTRUCTURE_FAILED` and power codes, not due/kind codes | F-04 |

**Evidence matrix:** Night caller [source-verified Pass]; formula + 15 loss [source-verified Pass]; notice codes [source-verified Pass]; enablement gap [source-verified F-04].

**Findings:** F-04 (Medium). No silent failure. **Regression:** + overdue generator fails at Night, loses 15, offers repair, backup disabled; - inspected/pre-due skipped.
