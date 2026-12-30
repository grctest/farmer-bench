# Stage 7 — Safety and compliance analogue: conservation restrictions and clawbacks

## Scope

Conservation lease restrictions are real constraints on field operations; a breach triggers a
clawback through the ledger; notice and renewal dates are published in observations; a missed
notice has a concrete consequence; obligations persist across ticks and the year boundary.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed | `enroll_crp` attaches `conservationRestriction { code:'CRP_COVER', noticeDay:185, clawbackCents:25000 }` to a leased parcel's lease | source-verified | pass |
| Exposed | `enroll_crp` gates: `program_eligible` parcel feature, owned or leased with an active lease, timely acreage report (`MISSING_ACREAGE_REPORT`), stacking conflict | source-verified | pass |
| Reachable | restriction is only available after CRP enrolment on a leased parcel; `create_lease` has no conservation parameter | source-verified | partial (LL-L4) |
| Executed — restriction | `agronomy.ts:1268` excludes conservation-restricted lease fields from crop development | source-verified | pass |
| Executed — breach detection | `crpRentalNight` (`transfers-night.ts:368,411`) runs at the CRP payment day, flags a non-cover, non-failed `cropStand` on the parcel | source-verified | pass |
| Executed — clawback | `applyLeaseClawback` (`lease-engine.ts:1755`) posts debit `fines`, credit `cash` up to available, remainder to `accounts_payable`, once per `lease_clawback:<leaseId>:<year>` | source-verified | pass |
| Executed — notice | `NOTICE-LEASE-BREACH-…` code `LEASE_CLARITY_BREACH` … | source-verified | pass (naming LL-L3) |
| Observable | `get_lease_status` publishes the restriction and notice/renewal status; `namedDeadlines` publishes `lease:…:notice`/`:renewal` | source-verified | pass |
| Effective — missed notice | for parcel-bound leases: auto-renew +5% uplift (`MISSED_NOTICE_RENT_UPLIFT_PCT`) and a `LEASE_RENEWAL` notice; **the opening lease has no `parcelId` and is skipped** | source-verified | **fail (LL-H2)** |
| Effective — notice bypass | `terminate_lease` ends a lease at any day without notice, penalty or clawback | source-verified | **fail (LL-H3)** |
| Settled | clawback posts once per lease-year via the application key; balanced ledger | source-verified | pass |
| Repeatable | restriction and clawback key persist across ticks; `nonProgramApplicationPrefixes` treats it as bookkeeping | source-verified | pass |

## Complete trace

1. `enroll_crp` → `state.programsState.applications += crp:<parcelId>`; lease gains
   `conservationRestriction`.
2. `agronomy` tick skips crop development on conservation fields.
3. `crpRentalNight` at the CRP payment day → `crpCoverCashCropBreached` → `applyLeaseClawback`
   → `postLedgerEntry` + `finance.cashCents` refresh + notice; unenrolls on breach.
4. `renewLeasesOnNoticeDay` (day 185) handles notice/renewal for parcel-bound leases.
5. `get_lease_status` + `buildObservation.deadlines` + `assertStateInvariants`.

## Findings

- LL-H2: the opening lease is exempt from the day-185 renewal sweep.
- LL-H3: `terminate_lease` bypasses notice, settlement and clawback.
- LL-L4: conservation terms exist only via CRP enrolment.
- LL-L3: breach notice code naming.

## Status

**Partially functional** — the restriction blocks crop development and a breach posts a balanced,
once-keyed clawback; but the opening lease evades renewal and `terminate_lease` lets a tenant
escape a restricted lease for free. Evidence: source-verified.
