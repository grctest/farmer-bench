# Stage 2 - Inspection and condition decay

Verdict: **partially functional**. Inspection is live; *decay* is failure-only,
not age-based.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Public tool | `inspect_infrastructure_asset` - infrastructure.ts:207-245 | source-verified | pass |
| Handler | `inspectInfrastructureAsset` - infrastructure-assets.ts:876-927 | source-verified | pass |
| Risk formula | `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` - infrastructure-assets.ts:890-893 | source-verified | pass |
| Seeded stream | `uniform(seed,'machinery',day,'infrastructure:<id>',0)` - infrastructure-assets.ts:894-900 | source-verified | pass |
| Failed draw effect | sets `failed/failedYearIndex/failedDay`, does **not** change condition - infrastructure-assets.ts:901-913 | source-verified | pass |
| Passed inspection | sets `lastInspectedDay/YearIndex` - infrastructure-assets.ts:902-905 | source-verified | pass |
| Night penalty | `max(0, conditionPct-15)` applied by `advanceInfrastructureNight` - infrastructure-assets.ts:3123-3130 | source-verified | pass |
| Overdue clock | `infrastructureOverdueDays` uses persisted origin across year boundary - infrastructure-service.ts:103-115 | source-verified | pass |
| Seed needed | tool rejects without run seed - infrastructure.ts:219-225 | source-verified | pass |

## Trace

Inspection computes overdue days from the persisted origin, draws a seeded
uniform, and marks the asset failed if the draw is under risk. It always
stamps the inspection date and clears the due-notice stamp. It never lowers
condition. The only condition penalty is the `-15` applied inside the Night
failure pass. Because `dueDay` is fixed, the clock rolls forward across a year
boundary through `(yearIndex-origin)*365 + day - dueDay`.

## Notes

- There is no age- or usage-based wear: a lucky, uninspected field entrance can stay at
  100% condition indefinitely. Two different failure semantics coexist
  (inspection marks `failed` with no condition loss; Night failure marks
  `failed` **and** removes 15 points). See F-FIELD-ENTRANCE-5.
