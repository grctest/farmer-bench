# Stage 11 — Failure modes

Persona question: do the named failures fail safely with no mint/duplication/silent reset, and is recovery actionable through a public tool?

## Evidence matrix

| Failure | Guard path (file:symbol) | Class | Result |
|---|---|---|---|
| Missing named landlord ID | Only abstract key (`reputation.ts:21`); catalogs have none (`community.ts:9`) | source-verified | **Material gap → LAND-01** |
| Missed renewal deadline | `renewLeasesOnNoticeDay` (`lease-engine.ts:1157-1256`) auto-renew +1yr, notice `LEASE_RENEWAL`; no cash mint | source-verified | Pass (safe, consequential) |
| Conservation breach with clawback | Enterprise clawbacks post ledger (`land-enterprises.ts:301-320`); leased CRP silently skipped (`transfers-night.ts:275-279`) | source-verified | **Fail → LAND-07** |
| Failed negotiation at expiry | `negotiation.ts:283-288,396-417`; notice `NEGOTIATION_EXPIRED` (`financial-lifecycle.ts:222-229`); recover by opening a new session | source-verified | Pass |
| Unpayable rent call | `paymentShortfallCents` (`obligations-night.ts:266-276`) → `mandatoryPaymentFailure` (`lending-night.ts:152-175`); no standing reset, no mint | source-verified | Partial → LAND-09 |
| Duplicate lease | `ALREADY_HELD` in `create_lease` (`leases.ts:135-137`); no invariant for lease id/field duplication | source-verified | **Fail → LAND-11** |
| Rejected renegotiation rollback | Refusal branches mutate only standing + request record; no cash/lease change (`land-auctions.ts:626-653`, `community.ts:760-786`) | source-verified | Pass |

## Full trace

- **Public tool/action + exact schema** — `give_lease_notice`, `terminate_lease`, `open_negotiation`, `request_rent_renegotiation`, `get_upcoming_obligations`.
- **Registration/availability predicate** — tools phase `M/A/E`, dispatcher validation + normalization (`dispatcher.ts:1384-1389`, `tool-validation.ts:39-71`).
- **Handler** — guards are inside handlers (pre-mutation checks); no handler exception paths mint cash for these tools.
- **Engine mutation** — safe paths mutate standing/notices/status only; rent postings remain balanced.
- **Scheduler/Night caller** — expiry/renewal/rent Night sweeps.
- **Persisted state + invariants** — `assertStateInvariants` hub does not check lease duplication (stage 12).
- **Observation/alert** — rejection codes `UNKNOWN_LEASE`, `ALREADY_HELD`, `LEASE_TERMINATED`, `RENEGOTIATION_REFUSED`, `NEGOTIATION_EXPIRED`, `RENT_RENEGOTIATION_EXPIRED` (latter unreachable, stage 13).
- **Ledger/NAV settlement** — no unbalanced posting observed in source on guard paths.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Guards execute before mutation |
| Effective | **Partial** | Leased CRP conservation failure silent |
| Observable+recoverable | **Partial** | One rejection notice unreachable |
| Settled+durable | Pass | No mint on guard paths |
| Repeatable+economical | Pass | Guards fail safely |

**Stage verdict: Partially functional** — most guards are real and non-destructive; three named failure paths are silent or absent.
