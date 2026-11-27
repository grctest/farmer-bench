# Stage 7 — Settlement and profit

Verdict: **Not verifiable** from source alone.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Rent, loan, tax and upkeep settlement tools are single registrations (source-verified) |
| Reachable | Pass | Payment deadlines and enabling tools disclosed through `get_upcoming_obligations`/observation (source-verified) |
| Executed | Pass | Fixed Night order in `createFinanceSystem` includes `leaseRentNight`, `machineryLeaseNight`, `propertyTaxNight`, `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight` (source-verified) |
| Effective | Pass | `postLedgerEntry` posts cash/debt/receivables once; lien guards gate asset sales (source-verified) |
| Observable/recoverable | Pass | `get_nav_breakdown`, `get_credit_status`, notices (source-verified) |
| Settled/durable | Pass | `computeDetailedNav` land/machinery/water/automation/structures buckets; `assertStateInvariants` live (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed 365-day expansion reconciliation to NAV; bankruptcy/covenant/recovery paths not runtime-probed |

## Trace

`landEnterpriseNavBucket` is explicitly excluded from the NAV asset total (already realised in cash), avoiding the former land-enterprise double count; `computeDetailedNav` (`scoring.ts:1484`) nonetheless reports it as a named bucket. `assertStateInvariants` (`invariants.ts:104`) calls `assertLand`, `assertLandEnterpriseState` and the advanced-systems/lease invariants, so ids and acres stay bounded across ticks. Source-only analysis cannot establish that an expansion path pays back or that a second cycle reaches terminal state; no runtime probe was run.
