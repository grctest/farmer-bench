# Stage 1 — Orientation

Does status expose the two published bands, committed acres and the day-90/day-120 duties?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Two bands published (easement, hunting lease) with payment and duty/day terms | `publishedLandEnterpriseBands` | src/farmbench/engine/land-enterprises.ts:85-107 | source-verified |
| Easement duty due day 120, hunting lease 90 | `LAND_ENTERPRISES` | src/farmbench/engine/land-enterprises.ts:70, 79 | source-verified |
| Committed vs croppable acres per field exposed | `landEnterpriseStatusView` `enrolledAcresByField` | src/farmbench/engine/land-enterprises.ts:665-677 | source-verified |
| Duty alerts (due/breached/honoured) with enabling tool | `landEnterpriseAlerts` | src/farmbench/engine/land-enterprises.ts:565-602 | source-verified |
| Read-only status tool | `get_land_enterprise_status` | src/farmbench/tools/registry/land-enterprises.ts:123-139 | source-verified |

## Trace notes

The status view publishes both bands (with their day-90/120 duty days), per-field enrolled vs croppable acres, clawback previews and duty alerts. An agent can see everything it needs before enrolling.
