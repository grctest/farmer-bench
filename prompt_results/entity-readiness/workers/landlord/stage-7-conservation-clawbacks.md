# Stage 7 — Safety and compliance analogue: conservation restrictions and clawbacks

Persona question: are lease conservation restrictions real field constraints, does a breach claw back through the ledger, and are notice/renewal dates published with consequences?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Notice/renewal dates published | `observe-alerts.ts:448-464` publishes `lease_notice`/`lease_renewal` deadlines; `get_lease_status` returns `noticeDay`/`noticeFiledDay` (`leases.ts:1056-1062`) | source-verified | Pass |
| Missed notice has a consequence | `lease-engine.ts:1157-1256` auto-renews at day 185 with recalculated rent; notice `LEASE_RENEWAL` at `:1238-1247` | source-verified | Pass |
| Conservation easement is a real field constraint | `land-enterprises.ts:34,213` (`enterpriseUse='conservation_easement'`), `agronomy.ts:605` skips such fields | source-verified | Pass (enterprise, not lease) |
| Easement/enterprise breach clawback posts to ledger | `land-enterprises.ts:301-320,440-497` posts balanced clawback entries | source-verified | Pass (enterprise, not lease) |
| **Lease** conservation restriction + clawback | None: no lease-level restriction field in `LeaseAgreement` (`lease-engine.ts:37-64`); `crpEnrollmentEffects` (`programs.ts:512-535`) is barrel-only | source-verified | **Fail → LAND-07** |
| CRP rental/breach applies to leased parcels | `enroll_crp` admits leased parcels with active lease (`leases.ts:1195-1223`); `crpRentalNight` filters `tenure==='owned'` (`transfers-night.ts:275-279`) | source-verified | **Fail → LAND-07** |
| Advisory notice helpers wired | `leaseNoticeRequiredDay` (`leases.ts:15`) and `missedNoticeRecurrenceDay` (`:52`) only in public barrels | source-verified | **Fail → LAND-14** |

## Full trace

- **Public tool/action + exact schema** — `give_lease_notice` (`leases.ts:1071-1131`, required `leaseId`/`lease_id`, `filedDay` ignored), `terminate_lease` (`:1136-1185`), `enroll_crp`/`unenroll_crp` (`:1190-1304`), `enroll_land_enterprise` (`land-enterprises.ts`).
- **Registration/availability predicate** — `leases.ts:109-1305` orders 28–31; phase `M/A/E`; `registry.ts:157`.
- **Handler** — `give_lease_notice` writes `lease_notice:<leaseId>:<day>` into `programsState.applications` and emits a deduplicated `LEASE_NOTICE_GIVEN` notice; `enroll_crp` writes `crp:<parcelId>`.
- **Engine mutation** — day-185 renewal re-prices rent via `leaseRenewalTerms` (`lease-engine.ts:595-613`) and writes `noticeYearIndex/renewalYearIndex`; the conservation-easement clawback path posts ledger entries but belongs to land enterprises, not leases.
- **Scheduler/Night caller** — `crpRentalNight` (`finance-system.ts:131`), `settlementSweepsNight` → `renewLeasesOnNoticeDay` (`:137`), `landEnterpriseNight` clawback sweep.
- **Persisted state + invariants** — `programsState.applications`, `field.enterpriseUse`, `leases.agreements`; no lease-conservation invariant.
- **Observation/alert** — notices `LEASE_RENEWAL`, `CRP_BREACH`, land-enterprise clawback notices; `buildObservation` deadlines.
- **Ledger/NAV settlement** — CRP breach fine posts `fines`/`cash` only for owned parcels; enterprise clawback posts for enrolled fields.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Notice/termination/CRP tools live |
| Reachable | **Partial** | Leased-parcel CRP admitted by tool but never settles |
| Executed | Pass | Notice/renewal execute |
| Effective | **Fail** | No lease-level conservation constraint or clawback |
| Observable+recoverable | Pass | Deadlines and notices published |
| Settled+durable | Pass | State persisted |
| Repeatable+economical | **Partial** | Leased CRP silently inert each year |

**Stage verdict: Partially functional** — notice/renewal works; lease conservation/clawback is an enterprise mechanic, not a landlord mechanic.
