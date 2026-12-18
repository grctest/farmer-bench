# Stage 8 — Performance, coaching and autonomy

**Verdict: Partial (High LL-03, Medium LL-07, High LL-04).** Standing, offer history and expiry are visible, and good dealing measurably improves renewal/renegotiation terms; the landlord counterparty is not a rubber stamp, but the agent has no accept/counter/refuse action and the walk-away direction is inconsistent.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_negotiation_status`, `get_reputation`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`. |
| Reachable | Pass | All reads are phase `'*'` or `M/A/E`; no hidden prerequisites. |
| Executed | Pass | `submitNegotiationOffer` emits `ACCEPTED`/`COUNTERED`/`REFUSED`; `renewLeasesOnNoticeDay` applies standing-based terms and refusal below 15. |
| Effective | Partial | Terms improve with standing on renewal/renegotiation, but the negotiation walk-away moves the other way (LL-04). |
| Observable and recoverable | Partial | `publicNegotiationSessions` shows status/score/factor/expiry and offers, but no `roundsRemaining` or `nextEnablingTool`; expiry deadline names a status tool (LL-07). |
| Settled and durable | Pass | `relationshipScore` grows +2 per conceded round and persists in the session; a refused deal docks standing (-2) on rent renegotiation. |
| Repeatable and economical | Partial | A neglected relationship does not silently recover (no auto-decay, no auto-repair), but the agent cannot formally accept a counter (LL-03). |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Agent sees standing | `get_reputation`; `publicNegotiationSessions.relationshipScore`/`relationshipFactor` | source-verified |
| Agent sees offer status | `session.status`, `offers[]`, `agreedPriceCents`, `markCents`/`acceptedBand` (`advanced-systems-negotiation.ts:32-54`) | source-verified |
| Agent sees rounds / expiry | `maxRounds`, `openedDay`, `expiresYearIndex`/`expiresDay`; rounds only derivable from `offers[]` (LL-07) | source-verified |
| Next enabling action | Deadlines name tools; no per-session `nextEnablingTool` (LL-07) | source-verified |
| Good dealing improves terms | `leaseRentMultiplier` discount up to 5%, renegotiation fair floor moves with score, +2 per conceded round (`negotiation.ts:567-580`) | source-verified |
| Landlord autonomy simulated | hidden seeded reservation + jittered concessions + acceptance tolerance (`negotiation.ts:205-368`), max-round refusal, below-15 renewal refusal | source-verified |
| No silent recovery | Only explicit writers (`adjustReputation` from late rent, renewal delta, renegotiation decision) move standing | source-verified |
| **No agent accept/counter/refuse** | registry grep: no such negotiation actions; `terms` absent from provider schema | source-verified |

## Complete trace

- **Public tool/action and schema:** read tools above; `make_negotiation_offer` (`priceCents`), `withdraw_negotiation`, `reopen_negotiation`, `request_rent_renegotiation`/`decide_rent_renegotiation`.
- **Registration/availability predicate:** as stages 1–5; no autonomy-specific gate.
- **Handler:** `submitNegotiationOffer` decides acceptance from hidden threshold; `decideRentRenegotiationForState` applies +1/-2 standing.
- **Engine mutation:** session offers/score, reputation, lease rent.
- **Scheduler/Night caller:** `expireNegotiationSessions`, `renewLeasesOnNoticeDay`, `leaseRentNight`.
- **Persisted state and invariants:** bounded scores, session state, lease/parcel rent.
- **Observation/alert:** `NOTICE-NEGOTIATION-EXPIRED`, `LEASE_RENEWAL`, `RENT_RENEGOTIATION_*`.
- **Ledger/NAV settlement:** standing bucket in holding NAV; no NAV change on a refused offer beyond the standing delta.
- **Exact source symbols:** `publicNegotiationSessions`, `submitNegotiationOffer`, `negotiationAcceptancePriceCents`, `leaseRenewalTerms`, `adjustReputation`.

## Open findings

LL-03 (High), LL-04 (High), LL-07 (Medium).

Runtime behavior was not re-probed; all conclusions derive from current source.
