# Stage 13 — Deadline observability and negotiation recovery

**Verdict: Partial (Medium LL-07, LL-06).** Notice/renewal/rent dates and the 14-day offer expiry are published with specific codes, and lapsed offers and unanswered rent calls are recoverable; the expiry deadline names a read-only tool and the accepted-lease outlet does not itself enforce expiry.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_observation`/`get_negotiation_status`/`get_lease_status`/`get_upcoming_obligations`; deadlines in observation. |
| Reachable | Pass | Deadlines are in the base `buildObservation` (`observe.ts:4304-4308, 4688`); provider trimming can drop the reputation slice but not the tools. |
| Executed | Pass | Night expiry sweeps set statuses and emit notices. |
| Effective | Partial | Reopen re-seeds hidden reservation from the reopen day; accepted lease can settle after expiry (LL-06). |
| Observable and recoverable | Partial | Expiry deadline enables `get_negotiation_status`, not `reopen_negotiation`; no explicit `roundsRemaining` or `nextEnablingTool` (LL-07). |
| Settled and durable | Pass | Session/request statuses persisted; settlement note `'settled'` prevents double-binding. |
| Repeatable and economical | Pass | Reopen is one-shot per lapsed session and cannot be used to bisect the hidden reservation (`negotiation.ts:639-650`). |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Notice/renewal dates published | `observe-alerts.ts:783-800` with `give_lease_notice`/`get_lease_status` | source-verified |
| 14-day offer expiry published | `observe-alerts.ts:802-818` `negotiation_expiry` deadline | source-verified |
| Specific rejection codes when missed | `EXPIRED`, `SESSION_NOT_LAPSED`, `LEASE_TERMINATED`, `RENT_RENEGOTIATION_*`, `NEGOTIATION_EXPIRED` notice | source-verified |
| Lapsed offer reopenable | `reopen_negotiation` (`leases.ts:679-766`) → `reopenNegotiationSession` (`negotiation.ts:611-670`) | source-verified |
| 35% weight / 8% spread bounded outcome | `RELATIONSHIP_FACTOR_MIN/MAX = 0.5/1.5`; renegotiation floor/cap 0.9/1.1; acceptance tolerance 2% (`negotiation.ts:177-203, 280-282`, `lease-engine.ts:1022-1023`) | source-verified |
| Unanswered rent call recoverable | `postUncoveredObligation` + `get_upcoming_obligations` + `borrow_operating_line` enabling tool | source-verified |
| **Expiry hint points to status tool** | `namedDeadlines` enables `get_negotiation_status` (`observe-alerts.ts:816`); LAND-10 pins it | source-verified |
| **Negotiated lease has no expiry guard** | `settle_negotiated_lease` vs `settle_negotiated_sale` | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_observation`, `get_negotiation_status` (`sessionId`), `reopen_negotiation` (closed schema `sessionId`/`session_id`), `get_lease_status`, `get_upcoming_obligations`, `borrow_operating_line`.
- **Registration/availability predicate:** deadlines are `'*'`-phase reads; reopen is `M/A/E`.
- **Handler:** deadline projection from persisted state; reopen validates `['expired','refused','withdrawn']` and `note !== 'settled'`.
- **Engine mutation:** session reopened with re-seeded reservation, cleared offers and fresh 14-day expiry.
- **Scheduler/Night caller:** `expireNegotiationSessions`, `expireRentRenegotiationsForState`.
- **Persisted state and invariants:** bounded scores, session status, request decision dates.
- **Observation/alert:** deadline ids `lease:<id>:notice`, `lease:<id>:renewal`, `negotiation:<id>:expiry`, `lease_rent:<id>`; notices.
- **Ledger/NAV settlement:** no posting on reopen; rent obligations remain payable.
- **Exact source symbols:** `namedDeadlines`, `buildObservation`, `publicNegotiationSessions`, `reopenNegotiationSession`, `expireNegotiationSession`.

## Open findings

LL-07 (Medium), LL-06 (Medium), LL-04 (High, cross-ref for "bounded outcome both sides can accept" — the bound exists but is directionally wrong).

Runtime behavior was not re-probed; deadline projection and recovery paths are source-verified.
