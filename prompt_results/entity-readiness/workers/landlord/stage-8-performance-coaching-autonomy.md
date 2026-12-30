# Stage 8 — Performance, coaching and autonomy

## Scope

The agent can see standing, offer status, rounds remaining and expiry, and a next enabling action;
consistent good dealing measurably improves terms; the landlord's autonomy (accept, counter, refuse)
is simulated rather than a rubber stamp; a neglected relationship does not silently recover.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed — standing | `get_reputation` (with/without counterparty) and observation `reputation[]` | source-verified | pass |
| Exposed — offer status | `get_negotiation_status` → `publicNegotiationSessions` (status, offers, maxRounds, relationshipScore, relationshipFactor, expires) | source-verified | pass |
| Exposed — rounds remaining | not published; the agent must compute `maxRounds − round` from `offers` | source-verified | **gap (LL-M9)** |
| Exposed — expiry + next action | `buildObservation` `deadlines` → `negotiation:<id>:expiry` with `enablingTool: 'get_negotiation_status'`; lease notice/renewal deadlines with `give_lease_notice`/`get_lease_status` | source-verified | pass |
| Reachable | all observation/deadline tools phase-open; no gating | source-verified | pass |
| Executed — good dealing improves terms | renewal discount = 5% at score 100 (vs 5% premium at 0); renegotiation fair rent −5%/ +5%; negotiation factor 0.825 vs 1.175 | source-verified | pass |
| Executed — landlord counters/refuses | `submitNegotiationOffer` computes a seeded hidden reservation, accepts only if the offer crosses it, otherwise counters with jittered per-round concessions and refuses at `maxRounds` | source-verified | pass |
| Executed — landlord refuses renewal | `leaseRenewalTerms` returns `renews:false` for score < 15, but `renewLeasesOnNoticeDay` neither terminates nor updates the lease | source-verified | **fail (LL-H5)** |
| Executed — renegotiation autonomy | the *agent* calls `decide_rent_renegotiation` to accept/refuse the landlord's response; the engine only prices the band | source-verified | partial (agent-driven answer) |
| Effective — neglect has consequences | late rent −4; refused renegotiation −2; renewal refusal threshold 15; no automatic recovery/decay toward 50 | source-verified | pass |
| Observable — coaching | refusal codes carry `enablingTool`; expiry notice carries `reopen_negotiation`; late-rent notice mentions the tenancy | source-verified | pass |
| Repeatable | seeded negotiation replay is deterministic | source-verified | pass |

## Complete trace

- Observation: `buildObservation` → `namedDeadlines` (lease/negotiation) and `reputation`.
- Negotiation: `open_negotiation` → `make_negotiation_offer` (seeded accept/counter/refuse).
- Renewal: `renewLeasesOnNoticeDay` → `leaseRenewalTerms`.
- Renegotiation: request → pending → `decide_rent_renegotiation` (dispatcher-blocked, LL-C1).

## Findings

- LL-C1: the renegotiation decision path is unreachable, so the "unanswered rent call" recovery
  cannot complete.
- LL-H5: refusal at renewal does not end the tenancy.
- LL-M9: no `roundsRemaining` or next enabling action in the session payload.
- LL-H4: accepted renegotiations reward the agent's own standing (+1).

## Status

**Partially functional** — negotiation autonomy is modelled with seeded accept/counter/refuse and
standing visibly prices terms; landlord refusal at renewal is inert and the renegotiation decision
cannot be dispatched. Evidence: source-verified.
