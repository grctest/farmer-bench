# Stage 7 — Observation and alerts (crop insurance)

Verdict: **pass** — status tool and `buildObservation` disclose policies, deadlines, holds and enabling tools. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `get_insurance_status` reports deadlines, policies, holds, premiums, non-crop policies | source-verified | `observe.ts:1122-1180` | pass |
| `namedDeadlines` publishes sales-closing/acreage/premium/Dec-10 | source-verified | `observe-alerts.ts:425-483` | pass |
| Per-policy deadlines also published | source-verified | `observe-alerts.ts:468-484` | pass |
| Enabling tools validated against registry | source-verified | `observe-alerts.ts#push:378-396` | pass |

## Full trace

- **Public tool/action + schema:** `get_insurance_status`, `get_observation`, `get_upcoming_obligations`.
- **Registration/availability:** phase `*`.
- **Handler:** `buildObservation` + `namedDeadlines` + `upcomingObligationItems` (insurance premiums at `:147-175`).
- **Engine mutation:** none.
- **Scheduler/Night:** night posts are reflected in next observation.
- **Persisted state/invariants:** persisted reads re-run invariant checks.
- **Observation/alert:** `INSURANCE_PREMIUM_DUE` notice, holdActive/holdCleared flags, 60-day deadline horizon.
- **Ledger/NAV:** cashFlow view uses the same premium items as settlement.
- **Fix refs:** none blocking for this entity.
