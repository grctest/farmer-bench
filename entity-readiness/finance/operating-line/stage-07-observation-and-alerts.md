# Stage 7 — Observation and alerts (operating line)

Verdict: **partial** — notices and payable wall disclose most state, but the read tool hides prime/rate and deadlines omit day 275/306. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `buildObservation` exists with alerts/notices/deadlines/cashFlow | source-verified | `engine/observe.ts#buildObservation`, `observe.ts:2067-2068` | pass |
| Notice enabling tools validated against registry | source-verified | `observe.ts:338-341`, `observe-alerts.ts#noticeEnablingTool:2083` | pass |
| Payable wall includes term loans and insurance premiums | source-verified | `obligations-night.ts:133-175` | pass |
| `get_credit_status` discloses position terms / next payment | source-verified | `tools/registry/finance.ts:911-925` | **fail (F-03)** |
| `namedDeadlines` includes operating-line due / covenant day | source-verified | `observe-alerts.ts:378-...` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_observation`, `get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`.
- **Registration/availability:** observe tools phase `*`; obligation items recomputed each round.
- **Handler:** `buildObservation` projects fields, cash runway, work orders, alerts, deadlines, notices, postings, opportunities.
- **Engine mutation:** none (read path).
- **Scheduler/Night:** `upcomingObligationItems` reads persisted term loans/premiums; no mutation.
- **Persisted state/invariants:** validation re-runs on persisted reads (`code-quality-improvements.md`; `engine/state/invariants.ts`).
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE`, `COVENANT_*`, `OVERDRAFT_DISTRESS`, `OPERATING_LINE_FROZEN` all name an enabling tool.
- **Ledger/NAV:** observation `cashFlow` uses the same obligation items as settlement (`finance.md:35`).
- **Fix refs:** F-03, F-09.
