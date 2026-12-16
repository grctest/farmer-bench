# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are valid kinds, payment bands, restrictions, duty dates, active enrollments and clawback previews discoverable, and does status return full alerts and terms?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_land_enterprise_status`, `get_observation`, `get_profit_levers` |
| Registration | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (four tools: enroll, honour duty, terminate, status) |
| Engine | `src/farmbench/engine/land-enterprises/…` → `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView` (691), `#publishedLandEnterpriseBands` (81), `#landEnterpriseAlerts` (604), `#LAND_ENTERPRISES` (59) |
| Terms | conservation easement 6,500 c/ac, restricts cropping, day-120 stewardship duty; hunting lease 2,500 c/ac, day-90 safety duty |
| Observation | alerts and status fields from the same helpers
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
