# Stage 4 - Critical survival

Do critical alerts, deadlines and enabling tools survive truncation, and is the loss flagged?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| High/critical alerts extracted | Pass | `decisionCriticalPreview` (`dispatcher-transcript.ts:206-228`) |
| Deadlines extracted | Pass | `:229-235` |
| Enabling tools carried on deadline/alert records | Yes, as part of each record | `:230-233` (deadline objects include `enablingTool`) |
| Cash flow preserved | Pass | `:236-238` |
| Herd care preserved | Pass | `:239-248` |
| Overflow of alerts/deadlines flagged | Pass | `alertsDropped`/`deadlinesDropped` + dropped ids (`:224-234`) |
| Other decision slices preserved | No | only the four shapes above |
| Array-rooted payload handled | No | `:195-197` returns undefined |
| Critical text bounded | Pass, but can cut JSON | `:270-276` (`slice(0, 1200)`) |

## Trace

- Alerts are filtered to `high`/`critical`, capped at 8, and any overflow is disclosed with a count and ids. Deadlines are capped at 8 with the same disclosure. Cash flow and due herd care are copied whole.
- Defect (F-13-02, Medium): the extractor understands only `alerts`, `deadlines`, `changes.alerts`, `changes.deadlines`, `cashFlow` and `herdCare`. A bounded `get_observation` can therefore hide notices (with their enabling tools), work-order changes, field changes or finance detail with no critical summary. Notice records and work orders are decision-critical for agent recovery.
- Defect (F-13-03, Low): the `CRITICAL:` block is `JSON.stringify(critical).slice(0, 1200)`, so a large critical set is cut mid-token and cannot be parsed.
- Defect (F-13-05, Low): for an array-rooted read there is no critical extraction at all.
