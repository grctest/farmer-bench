# Stage: Alerts and observation

Verdict: **Partially functional**

Actionable care alerts are surfaced, but their next-window metadata can point a year too far.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| prune/thin alerts with enabling tools | `#perennialBlockAlerts` (1420-1454) | Observable | source-verified |
| severity late>30 | 1433, 1448 | Observable | source-verified |
| alerts surfaced in observations | `observe-views.ts` (3401); `perennialPaybackAlerts` (1008-1034) | Observable | source-verified |
| block view in field observation | `observe-alerts.ts` (3030-3050); `observe.ts` (889-900) | Observable | source-verified |
| nextOpenDay/nextOpenYearIndex | 1386-1392, 1435-1436, 1450-1451 | GAP (M-02) | source-verified |

Trace: `perennialBlockAlerts` iterates fields with a block and emits `perennial:prune:<fieldId>` / `perennial:thin:<fieldId>` (plus frost, disease and unharvested-year alerts) with the expected window and an enabling tool. `buildObservation`'s field view exposes age, years-to-bearing, crop load, last prune/thin year and the next tool; the alerts carry the actual windows. Defect: `daysPastWindow` treats any day before a non-wrap window as already late by last year's remainder, and `nextOpenYearIndex: late > 0 ? yearIndex + 1 : yearIndex` then says the window reopens next year even though it opens later this year (and for the wrap dormant window, a day between end and start also reopens this year). The observation itself does not list explicit due dates, relying on the alerts for them (finding M-02).
