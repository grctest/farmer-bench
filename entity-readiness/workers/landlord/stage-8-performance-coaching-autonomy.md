# Stage 8 — Performance, coaching and autonomy

Persona question: can the agent see standing/offer status/rounds/expiry and a next enabling action, does good dealing measurably improve terms, and is the landlord's accept/counter/refuse autonomous rather than a rubber stamp?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Standing visible | `get_reputation` (`community.ts:99`), `get_observation.reputation` (`observe.ts:1371`) | source-verified | Pass |
| Offer status/rounds/expiry visible | `publicNegotiationSessions` (`advanced-systems-negotiation.ts:7-28`) publishes status, `maxRounds`, `expiresYearIndex/Day`, offers | source-verified | Pass |
| Next enabling action visible | `get_negotiation_status` returns contract fee bands; expiry notices; lease deadlines with enabling tools (`observe-alerts.ts:465-476`) | source-verified | Partial → LAND-10 |
| Good dealing measurably improves terms | `negotiate_lease` 0–5% discount above score 65 (`community.ts:758-759`); `leaseRentMultiplier` 0.95–1.05 (`lease-engine.ts:585-589`) | source-verified | Partial → LAND-02/03 |
| Landlord autonomy (accept/counter/refuse) | `submitNegotiationOffer` (`:324-372`) returns ACCEPTED/COUNTERED/REFUSED/EXPIRED against hidden seeded reservation; `negotiate_lease` refuses below 65 | source-verified | Pass |
| Neglected relationship does not silently recover | `renewLeasesOnNoticeDay` adds +1 standing to `lease:<id>` when `cash>=0` and not terminated (`lease-engine.ts:1184-1199`); no decay path | source-verified | **Fail → LAND-02** |

## Full trace

- **Public tool/action + exact schema** — `get_negotiation_status` (`sessionId`), `get_reputation` (`counterpartyId`), `get_observation` (read-only).
- **Registration/availability predicate** — all phase `*`; single registrations.
- **Handler** — read handlers project persisted truth; `make_negotiation_offer` returns `counterOfferCents` and a redacted session snapshot (`advanced-systems.ts:465-479`).
- **Engine mutation** — none for reads; offers mutate session status/offers in `negotiation.ts`.
- **Scheduler/Night caller** — expiry and renewal Night sweeps (stages 4, 7).
- **Persisted state + invariants** — `state.negotiation.sessions`, `state.reputation`; validated by advanced-systems/community invariant groups.
- **Observation/alert** — `buildObservation` notices; `get_negotiation_status` is the narrow read for offer internals.
- **Ledger/NAV settlement** — none from observation; terms feed future rent only.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Read tools visible |
| Reachable | Pass | phase `*` |
| Executed | Pass | Autonomy is real for negotiation sessions |
| Effective | **Partial** | Improvement exists but on split keys; no decay |
| Observable+recoverable | **Partial** | Offer expiry lacks proactive deadline |
| Settled+durable | Pass | Persisted |
| Repeatable+economical | Pass | — |

**Stage verdict: Partially functional** — the bargaining automaton is genuine; the relationship feedback that should coach it is fragmented.
