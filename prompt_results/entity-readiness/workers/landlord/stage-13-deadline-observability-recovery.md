# Stage 13 — Deadline observability and negotiation recovery

Persona question: are notice/renewal dates and the 14-day offer expiry published through `buildObservation` with specific rejection codes, and can a lapsed offer or unanswered rent call be recovered?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Notice/renewal dates published | `observe-alerts.ts:448-464` (`namedDeadlines`: `lease_notice`, `lease_renewal`); rent deadline with `get_upcoming_obligations` at `:465-476` | source-verified | Pass |
| 14-day offer expiry published in observation | No negotiation entry in `namedDeadlines`; only `get_negotiation_status` (`advanced-systems-negotiation.ts:22-23`) and `NEGOTIATION_EXPIRED` notices (`financial-lifecycle.ts:222-229`) | source-verified | **Fail → LAND-10** |
| Specific rejection code on missed deadline | `submitNegotiationOffer` returns `EXPIRED` (`negotiation.ts:283-288`); notice `NEGOTIATION_EXPIRED`; `RENT_RENEGOTIATION_EXPIRED` exists but unreachable | source-verified | Partial → LAND-08 |
| Lapsed offer reopenable | `open_negotiation` can create a fresh session (`advanced-systems.ts:284-395`); no in-place reopen | source-verified | Pass |
| 35% weight + 8% spread bounded outcome | Engine uses hardcoded `relationshipFactor` (`negotiation.ts:104-125`) and profile spread (`:106-108`); price band check `negotiatedSalePriceWithinBand` (`:58-69`) applies only to output sales | source-verified | Partial → LAND-03 |
| Unanswered rent call recoverable | `get_upcoming_obligations` surfaces `lease_rent`; no public "pay rent now" tool — payment is Night-automatic | source-verified | Pass (automatic) |

## Full trace

- **Public tool/action + exact schema** — `get_observation` (read), `get_negotiation_status` (`sessionId`), `get_upcoming_obligations`, `open_negotiation`, `make_negotiation_offer`, `give_lease_notice`.
- **Registration/availability predicate** — all phase `*`; no prereq.
- **Handler** — `buildObservation` composes `namedDeadlines` + notices (`observe.ts:1700-1810`); `get_negotiation_status` redacts reservation prices.
- **Engine mutation** — expiry mutates session status in `financial-lifecycle.ts:211-240`.
- **Scheduler/Night caller** — `financialLifecyclesNight` (`finance-system.ts:113`).
- **Persisted state + invariants** — `state.negotiation.sessions`, `state.notices` (unique ids via `core/ids.ts`).
- **Observation/alert** — see matrix; the gap is proactive deadline publication for negotiation expiry.
- **Ledger/NAV settlement** — no settlement on expiry; no cash movement.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Expiry runs Nightly |
| Effective | **Partial** | One expiry notice unreachable |
| Observable+recoverable | **Partial** | Offer expiry absent from `namedDeadlines` |
| Settled+durable | Pass | — |
| Repeatable+economical | Pass | Fresh session works |

**Stage verdict: Partially functional** — lease deadlines are exemplary; negotiation-expiry observability lags, and renegotiation expiry is dead code.
