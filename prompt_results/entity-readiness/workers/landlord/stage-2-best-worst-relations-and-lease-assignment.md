# Stage 2 — Best and worst relations and lease assignment

**Verdict: Partial (High LL-04).** Good dealing measurably improves renewal and rent-renegotiation terms and refusal below standing 15 is real; the primary negotiation path, however, prices the hidden walk-away in the wrong direction for a lease, so a poor relationship can settle cheaper than a good one.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Negotiation and rent-renegotiation tools registered once; `negotiationToolEntries` (`advanced-systems.ts:3104`) exposes the negotiation path; `request_rent_renegotiation`/`decide_rent_renegotiation` (`land-auctions.ts:672-861`). |
| Reachable | Pass | No hidden prerequisite; the landlord profile is selectable via `profileId:'neg-landlord-standard'` or `counterpartyKind:'landlord'`. |
| Executed | Pass | `submitNegotiationOffer` returns `ACCEPTED`/`COUNTERED`/`REFUSED`/`EXPIRED`/`INVALID`; `decideRentRenegotiationForState` applies accepted rent once. |
| Effective | **Fail (LL-04)** | `seededReservationPriceCents` uses `effectiveSpread = -spread` for `farmer_buys` (leases), so low standing lowers the landlord's minimum acceptable rent. `openingCounterQuoteCents` uses the opposite sign; the two are inconsistent. |
| Observable and recoverable | Pass | `get_reputation`, `get_negotiation_status`, `get_land_auctions` publish standing, offers and pending renegotiations; `reopen_negotiation` recovers lapsed sessions. |
| Settled and durable | Pass | Standing changes persist in `state.reputation`; rent change persists in lease + parcel via `withLeaseAnnualRent`. |
| Repeatable and economical | Partial | Renewal/renegotiation are repeatable; the sign inversion prevents a trustworthy best-vs-worst economic comparison. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| High standing improves renewal terms | `leaseRentMultiplier = 1.05 - score/1000`, `leaseRenewalTerms` renews only when `landlordScore >= 15` (`lease-engine.ts:694-724`) | source-verified |
| Low standing raises renegotiated rent | `renegotiateLeaseRent`: `fair = cycleFair * (1 + (50-score)/1000)`, floor 0.9× / cap 1.1× (`lease-engine.ts:1019-1024`) | source-verified |
| Standing moves terms within a published band | `negotiationRelationshipFactor` clamped to `[0.5, 1.5]` (`negotiation.ts:177-203`); `leaseRentMultiplier` 0.95–1.05 | source-verified |
| Poor relationship can refuse | `leaseRenewalTerms.renews === false` below 15; `submitNegotiationOffer` returns `REFUSED` past max rounds (`negotiation.ts:540-548`) | source-verified |
| Profile actually selected for the landlord | `open_negotiation` resolves profile by `profileId` or `counterparty_kind === kind` (`advanced-systems.ts:392-401`) | source-verified |
| **Walk-away direction inverted** | `seededReservationPriceCents` `:223-241` with `negotiationDirection` `:157-162`; `openingCounterQuoteCents` `:272-277` | source-verified |

## Complete trace

- **Public tool/action and schema:** `open_negotiation` (profileId / counterpartyKind / subjectKind:'lease' / subjectId:parcel), `make_negotiation_offer` (`priceCents`, `quantity`, optional `unit`), `get_negotiation_status`, `withdraw_negotiation`, `reopen_negotiation`, `request_rent_renegotiation` (`proposedRentCents`/`proposedRentCentsPerAcre`), `decide_rent_renegotiation` (`decision:'accept'|'refuse'`).
- **Registration/availability predicate:** `negotiationToolEntries` filter, `landAuctionsToolEntries` orders 108/108.5, `M/A/E`; owner-only gate on both renegotiation tools via `hasLeaseBindingAuthority`.
- **Handler:** `open_negotiation` resolves `relationshipScore` from `landlordReputationKey(state, subjectId)` and ignores caller `relationshipScore`/`fairPriceCents`/`reserve` (echoed in `ignoredArgs`); `decide_rent_renegotiation` delegates to `decideRentRenegotiationForState`.
- **Engine mutation:** new session with hidden `reservationPriceCents`, offers appended, request status `pending`→`accepted|refused|expired`; `adjustReputation(standingKey, +1|-2, ...)` on decision.
- **Scheduler/Night caller:** `expireRentRenegotiationsForState` (`obligations-night.ts:401`), `expireNegotiationSessions` (`financial-lifecycle.ts:215`).
- **Persisted state and invariants:** `state.negotiation.sessions`, `state.landAuctions.renegotiations`, `state.reputation`; scores bounded by `assertReputation`.
- **Observation/alert:** `get_land_auctions` shows renegotiations; `get_negotiation_status` shows relationshipScore and factor; notices `RENT_RENEGOTIATION_ACCEPTED/REFUSED`.
- **Ledger/NAV settlement:** accepted renegotiation updates both lease installments and parcel `annualRentCents`; standing delta flows to NAV bucket.
- **Exact source symbols:** `negotiationRelationshipFactor`, `seededReservationPriceCents`, `openingCounterQuoteCents`, `submitNegotiationOffer`, `renegotiateLeaseRent`, `leaseRenewalTerms`, `negotiationToolEntries`.

## Open findings

LL-04 (High) — invert `effectiveSpread` in `seededReservationPriceCents`. LL-03 (High, cross-ref) — no agent-side accept/counter/refuse limits how the agent exploits a good relationship.

Runtime behavior was not re-probed; source-derived sign analysis is conclusive without a dispatcher run.
