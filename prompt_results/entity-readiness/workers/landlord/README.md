# The landlord stakeholder — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial. Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b051-reaudit (fixed; no public-dispatcher probe authorized)`
- Ruleset: shipped catalog (`landlords.json`, `neighbours.json`, `negotiation/profiles.json`, `leases.json`, `finance.json`, `events.json`)
- Opening scenario: opening farm with `LeaseAgreement.landlordId = landlord-hansen` (40 acres); agent opens `neg-landlord-standard`, works rent renegotiation, conservation duties and standing.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only.
- Evidence: all material claims **source-verified** by direct reads of current `src/farmbench`. No `bun test`, check chain, live model or dispatcher run: runtime **not re-probed**. The prior deliverables (2026-11-27) are **committed-artifact/historical** and were re-derived, not trusted.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-1-identity-role-reachability.md` | Partially functional |
| 2 Best/worst relations and lease assignment | `stage-2-best-worst-relations-lease-assignment.md` | Partially functional |
| 3 Standing as gating credential | `stage-3-standing-gating-credential-reputation.md` | Partially functional |
| 4 Negotiation profile and rounds | `stage-4-negotiation-profile-round-scheduling.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-5-task-assignment-review-delegation.md` | Partially functional |
| 6 Rent settlement and standing in NAV | `stage-6-rent-settlement-standing-nav.md` | Mostly functional |
| 7 Conservation restrictions and clawbacks | `stage-7-conservation-clawbacks.md` | Partially functional |
| 8 Performance, coaching, autonomy | `stage-8-performance-coaching-autonomy.md` | Partially functional |
| 9 Specific duties: lease forms | `stage-9-lease-forms.md` | Mostly functional |
| 10 Interaction with land, finance, events | `stage-10-land-finance-events-interaction.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Deadline observability and recovery | `stage-13-deadline-observability-recovery.md` | Partially functional |
| 14 Year-boundary lease continuity | `stage-14-year-boundary-lease-continuity.md` | Partially functional |

## Findings

| ID | Severity | Summary |
|---|---|---|
| LD-01 | High | `open_negotiation` reads generic `COUNTERPARTY.landlord`, not named `landlord-hansen` |
| LD-02 | Medium | Prompt "no named landlord ID" premise is stale (catalog lessor exists) |
| LD-03 | Medium | Clawback cash-capped and triggered by any standing crop |
| LD-04 | Medium | Expiry published but no reopen/recovery tool |
| LD-05 | Low | `reputation.ts` header still claims reputation is not valued into NAV |

All five are re-verified against current source; none is fixed. See `findings-and-fixes.md`, `verification.md`.
