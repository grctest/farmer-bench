# Stage 7 — Profit and repeatability

Persona question: can a notice/renewal or termination cycle plus a share settlement complete inside 365 days, and do NAV, obligations and cash reflect the chosen terms?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | all cycle tools from stages 1-6 |
| Reachable | Partial | a second annual cycle requires the lease to renew on day 185 before the term ends |
| Executed | Partial | individual paths traced; full cycle not run |
| Effective | Partial | tenant NAV/obligations paths exist (`scoreFarmRun`, `get_upcoming_obligations`) but were not run |
| Observable/recoverable | Pass | notices and status tools for each step |
| Settled/durable | Not verifiable | year-boundary persistence not probed |
| Repeatable/economical | Not verifiable | no fixed-seed 365-day run |

## Trace

- **Tool/schema:** sequence `create_lease` → `settle_crop_share`/rent → `give_lease_notice` → renewal at day 185 or `terminate_lease`.
- **Registration/availability:** all entries present (stages 1-6).
- **Handler/engine mutation:** see stages 2-5.
- **Scheduler/Night caller:** `leaseRentNight`, `settleDueCropShare`, `renewLeasesOnNoticeDay`, `expireRentRenegotiationsForState`.
- **Persisted state/invariants:** `assertStateInvariants` includes lease structures per `lat.md/invariants.md`; not executed.
- **Observation/alert:** `get_lease_status`, `get_upcoming_obligations`.
- **Ledger/NAV:** `scoreFarmRun` reads ledger balances; lease rent and share postings reach it. Tenant NAV impact of the chosen terms was not quantified.
- **Source symbols:** `scoreFarmRun`, `upcomingObligationItems`, `renewLeasesOnNoticeDay`, `settleDueCropShare`.
- **Evidence class:** source-verified for path existence; historical for any prior profitability claim.

## Result

- Technical support: **partially functional** (paths exist; F-80-1).
- Economic viability: **not established.** A single seed or generic reference profitability would not prove this persona, and no run was authorized. The 365-day season repeatability gate is **Not verifiable** in a source-only audit.
