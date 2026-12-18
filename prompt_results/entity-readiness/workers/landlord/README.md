# Landlord counterparty entity audit (FarmBench individual-entity audit)

**Persona / evidence basis:** seed `farmbench-audit-landlord-01` (fixed, recorded; no dispatcher run), ruleset `standard`, opening scenario `default home-place farm` (the single `starting_lease` parcel, 40 acres, lessor `landlord-hansen`), horizon 365 days / 1,460 ticks. All findings are **source-verified** from the current tree unless explicitly marked `committed-artifact` or `historical`. No live model provider, no test command and no fixed-seed public-dispatcher probe were run; runtime behavior is **not re-probed**.

## Overall verdict

- **Technical support: Partially functional.** The named lessor, reputation key, profile, notice/renewal clock, rent/Night settlement, clawback and NAV bucket are all live and wired. The negotiated-lease settlement path does not honor its own agreed price, two advertised lease forms are not reachable from the provider schema, the agent cannot accept/counter/refuse a counterparty offer, and landlord standing moves the hidden walk-away price in the wrong direction.
- **Economic result: Partially functional / not verified.** Cash rent, flex rent and crop-share are engine-priced and bounded, and rent posts once through the ledger; but the negotiated lease price is overwritten with the band maximum, so the relationship's net value cannot be inferred from source alone. One seed cannot establish entity profitability; no runtime economic probe was performed.

## Section-3 stage index (one document per stage)

| # | Landlord-specific stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role and reachability | [stage-1-identity-role-reachability.md](stage-1-identity-role-reachability.md) | Pass with Low caveat |
| 2 | Best/worst relations and lease assignment | [stage-2-best-worst-relations-and-lease-assignment.md](stage-2-best-worst-relations-and-lease-assignment.md) | Partial (High) |
| 3 | Standing as gating credential and reputation | [stage-3-standing-gating-credential-and-reputation.md](stage-3-standing-gating-credential-and-reputation.md) | Partial (Medium) |
| 4 | Negotiation profile and scheduling of rounds | [stage-4-negotiation-profile-and-rounds.md](stage-4-negotiation-profile-and-rounds.md) | Partial (High + Medium) |
| 5 | Task assignment, review and delegation | [stage-5-task-assignment-review-delegation.md](stage-5-task-assignment-review-delegation.md) | Partial (Medium) |
| 6 | Rent settlement and standing in NAV | [stage-6-rent-settlement-and-standing-in-nav.md](stage-6-rent-settlement-and-standing-in-nav.md) | Pass |
| 7 | Conservation restrictions and clawbacks | [stage-7-conservation-restrictions-and-clawbacks.md](stage-7-conservation-restrictions-and-clawbacks.md) | Partial (Medium) |
| 8 | Performance, coaching and autonomy | [stage-8-performance-coaching-autonomy.md](stage-8-performance-coaching-autonomy.md) | Partial (High + Medium) |
| 9 | Specific duties: lease forms | [stage-9-specific-duties-lease-forms.md](stage-9-specific-duties-lease-forms.md) | Partial (High) |
| 10 | Interaction with land, finance and events | [stage-10-interaction-with-land-finance-events.md](stage-10-interaction-with-land-finance-events.md) | Pass with Medium caveat |
| 11 | Failure modes | [stage-11-failure-modes.md](stage-11-failure-modes.md) | Partial (Medium) |
| 12 | Economics, invariants and repeatability | [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) | Partial (Low) |
| 13 | Deadline observability and negotiation recovery | [stage-13-deadline-observability-and-negotiation-recovery.md](stage-13-deadline-observability-and-negotiation-recovery.md) | Partial (Medium) |
| 14 | Year-boundary lease continuity | [stage-14-year-boundary-lease-continuity.md](stage-14-year-boundary-lease-continuity.md) | Pass with Low caveat |

Each stage document carries the seven gate checks (Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical) plus the full engine trace.

- Consolidated findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md)
- Method, symbol resolution and non-probe statement: [verification.md](verification.md)

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 4 | LL-01, LL-02, LL-03, LL-04 |
| Medium | 6 | LL-05, LL-06, LL-07, LL-08, LL-09, LL-10 |
| Low | 3 | LL-11, LL-12, LL-13 |

## Resolved since prior audit

The prior report in this folder (`README.md`, `findings-and-fixes.md`, historical lead only) carried a single Low item (LL-A1: two landlord identities needing a resolver). Matching-audit notes also recorded LL-01..LL-05 as open. Current source shows the following are **resolved and must not be re-reported as open**:

- `landlord-hansen` is a real catalog row (`src/farmbench/catalog/data/community/landlords.json`, 40 acres) loaded by `loadCommunityCatalog`, seeded in reputation (`scenario.ts:811-815`), stamped on the opening lease (`scenario.ts:573`) and the default in `create_lease` (`leases.ts:437-440`). The old LL-01 "no named landlord" premise is corrected.
- `COUNTERPARTY.landlord` is exposed by `get_reputation`, `landlordReputationKey` resolves it to the active lease's named lessor, and `counterpartyKind` returns `landlord` for both ids (`negotiation.ts:52-57`).
- `neg-landlord-standard` matches the published profile: 5 rounds, 1%/1% concessions, 35% weight, 8% spread, 14-day expiry (`catalog/data/negotiation/profiles.json`).
- Named-lessor standing is priced into NAV (`scoring.ts:655-660`), rent-renegotiation terms (`lease-engine.ts:1019-1024`), renewal terms and refusal below 15 (`lease-engine.ts:694-724`), late-rent standing hits (`obligations-night.ts:426-438`) and negotiation standing source (`advanced-systems.ts:453-463`).
- A conservation breach posts a balanced clawback through the ledger once per lease-year (`lease-engine.ts:1723-1807`), called from `crpRentalNight`.
- An accepted lease negotiation has a binding tool (`settle_negotiated_lease`, `leases.ts:530-678`) and a lapsed session has a recovery tool (`reopen_negotiation`, `leases.ts:679-766`).
- `negotiationToolEntries` is exported (`advanced-systems.ts:3104`) and the 14-day offer expiry is published as an observation deadline (`observe-alerts.ts:802-818`).

Still open are the unit/band defect and fixed-only negotiated leases (LL-01), missing flex/crop-share reachability (LL-02), missing agent-side accept/counter/refuse (LL-03), the standing-direction inversion (LL-04), plus LL-05..LL-13 below.
