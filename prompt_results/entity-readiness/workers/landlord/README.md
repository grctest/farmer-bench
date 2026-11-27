# The landlord (counterparty audit) — agentic readiness (source-first audit)

**Overall verdict: Partially functional.**

## Recorded context

- Seed: `b051-source-audit (fixed; no dispatcher probe authorized)`
- Ruleset: shipped catalog (neighbours/landlords/competitors/markets/negotiation profiles)
- Opening scenario: Opening leased 40-acre parcel bound to `landlord-hansen`; agent negotiates `neg-landlord-standard`, renews on notice, manages conservation clawback.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only
- Runtime: **not re-probed** (no dispatcher run, no `bun test`, no live model). All claims are **source-verified** against current files; committed artifacts are historical dated evidence only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-1-identity-role-reachability.md` | Partially functional |
| 2 Best/worst relations and lease assignment | `stage-2-best-worst-relations-lease-assignment.md` | Partially functional |
| 3 Standing as gating credential | `stage-3-standing-gating-credential-reputation.md` | Partially functional |
| 4 Negotiation profile and round scheduling | `stage-4-negotiation-profile-round-scheduling.md` | Partially functional |
| 5 Task assignment, review and delegation | `stage-5-task-assignment-review-delegation.md` | Fully functional |
| 6 Rent settlement and standing in NAV | `stage-6-rent-settlement-standing-nav.md` | Fully functional |
| 7 Conservation restrictions and clawbacks | `stage-7-conservation-clawbacks.md` | Partially functional |
| 8 Performance, coaching and autonomy | `stage-8-performance-coaching-autonomy.md` | Partially functional |
| 9 Specific duties: lease forms | `stage-9-lease-forms.md` | Fully functional |
| 10 Interaction with land, finance and events | `stage-10-land-finance-events-interaction.md` | Mostly functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants and repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Deadline observability and negotiation recovery | `stage-13-deadline-observability-recovery.md` | Partially functional |
| 14 Year-boundary lease continuity | `stage-14-year-boundary-lease-continuity.md` | Mostly functional (source-only) |

## Top findings

- **### LD-01 (High) — Landlord negotiation standing uses a different key from leases and NAV**
- **### LD-02 (Medium) — Prompt premise "no named landlord ID" is stale**
- **### LD-03 (Medium) — Clawback is capped by current cash and uses a coarse breach proxy**
- **### LD-04 (Medium) — Negotiation expiry is published but a lapsed session has no reopen**
- **### LD-05 (Low) — `engine/reputation.ts` header claims reputation is never valued into NAV**

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for evidence classes.
