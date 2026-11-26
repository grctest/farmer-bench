# Stage 14 — Year-boundary lease continuity

Persona question: do lease/standing/crop-share obligations carry across the year boundary without duplication or erasure, and does next season's negotiation start from persisted standing?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Lease carries across boundary | `renewLeasesOnNoticeDay` rewrites agreement in place with `noticeYearIndex/renewalYearIndex = yearIndex+1` (`lease-engine.ts:1200-1217`); no duplicate append | source-verified | Pass |
| Standing carries across boundary | `state.reputation.counterparties` persists; bounded clamp (`reputation.ts:269-275`) | source-verified | Pass (on `landlord` and `lease:<id>` keys) |
| Crop-share obligation carries | `scheduled` items keyed by `dueYearIndex/dueDay` (`lease-engine.ts:990-995`); `settleDueCropShare` clears after settlement (`:1137-1139`) | source-verified | Pass |
| Invariants reject second lease / vanished rent | `assertUniqueIds` (`invariants.ts:789-844`) has no lease collection check; no unpaid-rent invariant | source-verified | **Fail → LAND-11** |
| Next negotiation uses persisted standing | `open_negotiation` derives relationship from `getBuyerStanding` → reputation (`advanced-systems.ts:348`, `buyer-standing.ts:46-49`), so yes for the `'landlord'` key | source-verified | Pass (but see LAND-02/06) |
| Renewal uses persisted standing | `renewLeasesOnNoticeDay` reads `lease:<leaseId>` key (`lease-engine.ts:1184-1186`), not `'landlord'` | source-verified | **Fail → LAND-02** |

## Full trace

- **Public tool/action + exact schema** — `get_lease_status` (`leases.ts:1026-1066`), `get_reputation`, `open_negotiation`, `request_rent_renegotiation`.
- **Registration/availability predicate** — phase `M/A/E`/`*`; no prereq.
- **Handler** — day-185 renewal is a Night system, not a tool; the agent can pre-empt with `give_lease_notice` or `terminate_lease`.
- **Engine mutation** — in-place lease rewrite; parcel rent mirrored; standing deltas to `lease:<id>`.
- **Scheduler/Night caller** — `finance-system.ts:137` → `lending-night.ts:94-129` on every Night including day 185 and year rollover.
- **Persisted state + invariants** — cross-year fields persist; invariant coverage gap remains.
- **Observation/alert** — `LEASE_RENEWAL` notice; `namedDeadlines` renewal entry.
- **Ledger/NAV settlement** — rent installments keyed by day 1/215 each year; balanced postings.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Renewal runs Nightly |
| Effective | **Partial** | Standing key split at boundary |
| Observable+recoverable | Pass | Renewal notice/deadline |
| Settled+durable | **Partial** | Persisted but invariant gap |
| Repeatable+economical | Pass (source-only) | No runtime re-probe |

**Stage verdict: Partially functional** — continuity is real; the standing identity and invariant gaps prevent a clean cross-year loop.
