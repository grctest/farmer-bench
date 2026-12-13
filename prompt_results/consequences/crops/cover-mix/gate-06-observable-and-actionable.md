# Gate 6 — Observable and actionable (cover mix)

Verdict: **Partial** (source-verified).

| Trace element | Evidence |
|---|---|
| Public observation | `get_intercrop_status` (read-only) returns per-field `companionId`, `ageDays`, `forageKgHa`, `nitrogenCreditKgHa`, `restDays`, `parasiteLoad`, `minimumTerminationAgeDays`, `terminationEligible`, `qualityFactor`, and an alert count (`src/farmbench/tools/registry/intercropping.ts:135-191`). |
| Alert producer | `intercropAlerts` (`intercropping.ts:515-568`): `intercrop:<field>` "still standing" severity `low`, enabling `terminate_intercrop`; below-floor graze alert severity `medium` enabling `get_intercrop_status`; no-herd alert severity `medium` enabling `buy_livestock`. |
| Enabling-tool resolution | `terminate_intercrop`, `get_intercrop_status`, `buy_livestock` all exist in the registry. |
| Field-status surface | `buildObservation`/`observe-views.ts` exposes cover-mix stage separately (`observe-views.ts:2382`, `:2844`). |

Gaps: there is no termination deadline, no seed-set risk alert, no frost alert and no biomass/GDD progress alert for a cover stand. Severity never rises above `low` for "still standing", even after the planting window of the following spring crop. A `frost` event could kill the stand through `crop-kill-gates` but no cover-specific alert precedes it.

Exact source symbols: `intercropAlerts`, `get_intercrop_status`, `buildObservation`.
Evidence class: source-verified.
