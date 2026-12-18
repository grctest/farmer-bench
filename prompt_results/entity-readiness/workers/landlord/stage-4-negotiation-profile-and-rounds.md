# Stage 4 — Negotiation profile and scheduling of rounds

**Verdict: Partial (High LL-04, Medium LL-07).** The profile constants are exactly as advertised and rounds/expiry are driven by the handler and the Night sweep; the concession/walk-away math is internally contradictory and the recovery hint is not published on the deadline.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `neg-landlord-standard` exists once in `catalog/data/negotiation/profiles.json`; duplicate ids rejected by `parseNegotiationCatalog` (`catalog/negotiation.ts:26-34`). |
| Reachable | Pass | `open_negotiation` finds the profile by id or `counterpartyKind:'landlord'`; subjectKind `'lease'` allowed (`advanced-systems.ts:402-409`). |
| Executed | Pass | `submitNegotiationOffer` increments rounds, returns `COUNTERED`/`ACCEPTED`/`REFUSED`/`EXPIRED`; `publicNegotiationSessions` redacts reservation prices. |
| Effective | **Fail (LL-04)** | Relationship weight changes concessions in one direction and the reservation in the opposite direction for leases. |
| Observable and recoverable | Partial | Expiry deadline published but names `get_negotiation_status` not `reopen_negotiation`; no explicit `roundsRemaining` (LL-07). |
| Settled and durable | Pass | Session offers, `relationshipScore`, `relationshipFactor`, expiry stored in `state.negotiation.sessions`; Night sweep sets `status:'expired'`. |
| Repeatable and economical | Partial | `reopenNegotiationSession` re-seeds the hidden reservation from the reopen day to prevent bisection; repeatable, but terms still inverted. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Profile is `neg-landlord-standard` with 5 rounds / 1% / 1% / 35% / 8% / 14 days | `catalog/data/negotiation/profiles.json` | source-verified |
| Expiry closes or resets the offer | `createNegotiationSession` sets expiry via `addDays(profile.expiry_days)` (`negotiation.ts:388-392`); `expireNegotiationSession` (`:686-698`); `reopenNegotiationSession` (`:611-670`) | source-verified |
| Each round driven by the handler | `submitNegotiationOffer` uses `nextRound`, `maxRounds`, `jitteredCounterConcession`, `counterQuoteForRound` (`negotiation.ts:434-587`) | source-verified |
| Missed deadline observable and recoverable | `NEGOTIATION_EXPIRED` notice (`financial-lifecycle.ts:228-238`); `reopen_negotiation` tool (`leases.ts:679-766`) | source-verified |
| Relationship weight shifts terms | `negotiationRelationshipFactor` used by both quote helpers; 35% weight yields factor 0.825..1.175 (`negotiation.ts:187-203`) | source-verified |
| **Walk-away inversion** | `seededReservationPriceCents` `effectiveSpread = -spread` for `farmer_buys` (`:236-241`) | source-verified |
| Round/expiry in observation | `namedDeadlines` `negotiation_expiry` with `get_negotiation_status` (`observe-alerts.ts:802-818`) | source-verified |
| Committed artifact only | `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-03/LAND-10 pins factor 0.878 and the enabling-tool name | committed-artifact |

## Complete trace

- **Public tool/action and schema:** `open_negotiation` (`profileId`, `sessionId`, `subjectKind`, `subjectId`), `make_negotiation_offer` (`sessionId`, `priceCents`, `quantity`, `unit`), `withdraw_negotiation` (`sessionId`/`session_id`), `reopen_negotiation` (`sessionId`/`session_id`, hand-written closed schema), `get_negotiation_status` (`sessionId`).
- **Registration/availability predicate:** advanced-systems negotiation entries (`get_negotiation_status` order 109 `'*'`, open 119 `'*'`, offer 120 `'*'`, withdraw 120.2 `M/A/E`, settle 120.5 `'*'`); `reopen_negotiation` order 28.6 `M/A/E`.
- **Handler:** price base from persisted session (`fairPriceCents`), caller fair price ignored; hidden reservation from seed/session/day; relationship score +2 per conceded round.
- **Engine mutation:** session `status`, `offers[]`, `relationshipScore`, `relationshipFactor`, expiry.
- **Scheduler/Night caller:** `expireNegotiationSessions` in `advanceFinancialLifecycles` (`financial-lifecycle.ts:215`).
- **Persisted state and invariants:** `state.negotiation.sessions` with no hidden field published; `publicNegotiationSessions` omits `reservationPriceCents`.
- **Observation/alert:** deadline + `NOTICE-NEGOTIATION-EXPIRED` naming `reopen_negotiation` in the notice text; `get_negotiation_status` shows `maxRounds`, `offers`, expiry.
- **Ledger/NAV settlement:** none during rounds; settlement only via `settle_negotiated_sale` (output) / `settle_negotiated_lease` (lease, see stage 9).
- **Exact source symbols:** `NegotiationProfile`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`, `expireNegotiationSession`, `reopenNegotiationSession`, `namedDeadlines`.

## Open findings

LL-04 (High) — sign inversion in the reservation helper. LL-07 (Medium) — deadline enabling tool and missing `roundsRemaining`/`nextEnablingTool`.

Runtime behavior was not re-probed; the profile/round/expiry facts are source-verified and the sign defect is provable by source arithmetic.
