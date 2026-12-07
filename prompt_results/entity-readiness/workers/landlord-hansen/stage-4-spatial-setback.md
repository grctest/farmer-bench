# Stage 4: Spatial and lease-notice interaction

**Verdict: PASS.** `landlordReputationKey` resolves a lease to `landlord-hansen` rather than the generic `landlord` key, and the lease-notice schedule is term-scoped. There is no distance/bearing seam for a lessor.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Lease → named lessor | PASS | `landlordReputationKey(state, leaseId)` returns `lease.landlordId` (`src/farmbench/engine/reputation.ts:173-186`) |
| Lease-less NAV call resolves named lessor | PASS | no-lease branch returns `agreements[0]?.landlordId` (`:178-183`), used by `src/farmbench/engine/scoring.ts:451` |
| Abstract `landlord` key maps to named | PASS | `getCounterpartyReputation` special case (`:148-155`) |
| Negotiation uses the same key | PASS | `src/farmbench/tools/registry/advanced-systems.ts:400-410` |
| Notice deadline published | PASS | `leaseNoticeRequiredDay()` → day 185 (`src/farmbench/engine/lease-shared.ts:13-22`) |
| Missed notice rolls forward | PASS | `missedNoticeRecurrenceDay` (`src/farmbench/engine/lease-shared.ts:24-30`); expiry sweep (`src/farmbench/engine/lease-engine.ts:1391-1444`) |

## Trace

- Public tools: `give_lease_notice`, `get_lease_status`, `negotiate_lease`.
- Handler: `landlordReputationKey` (`src/farmbench/engine/reputation.ts:173-186`).
- Engine mutation: notice entries in `programsState.applications` (`lease_notice:<id>:<day>`).
- Scheduler / Night caller: day-185 renewal (`src/farmbench/engine/lease-engine.ts:1391-1444`).
- Persisted state: lease agreement, notice entries.
- Observation / alert: `lease_notice`/`lease_renewal` alerts (`src/farmbench/engine/observe-alerts.ts:681-699`).
- Ledger / NAV: NAV uses the resolved key (`src/farmbench/engine/scoring.ts:449-454`).

## Note

The no-lease branch can resolve a terminated or non-representative agreement; see LH-02.
