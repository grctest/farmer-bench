# Stage 4 — Negotiation profile and scheduling of rounds

Persona question: does `neg-landlord-standard` really drive 5 rounds, 1%/1% concessions, 35% relationship weight, 8% spread and a 14-day expiry, with recoverable deadline handling?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Profile value set as described | `catalog/data/negotiation/profiles.json:35-48` (`max_rounds:5` :38; `initial_concession_pct:1` :39; `per_round_concession_pct:1` :40; `relationship_weight_pct:35` :41; `reservation_spread_pct:8` :42; `expiry_days:14` :43) | source-verified | Pass (catalog) |
| Each round driven by handler | `advanced-systems.ts:397-483` (`make_negotiationOfferTool`) → `negotiation.ts:269-373` (`submitNegotiationOffer`) | source-verified | Pass |
| `counterpartyKind` symbol | Not exported from `negotiation.ts`; field assigned at `:224`, typed in `advanced-systems-state.ts:70` | source-verified | **Fail → LAND-13** |
| Relationship weight actually shifts terms | `relationship_weight_pct` only in `schemas.ts:913` and catalog; no engine reader. `negotiation.ts:104-125` uses hardcoded `1-(score-50)/200` | source-verified | **Fail → LAND-03** |
| 8% reservation spread / 1%+1% concessions applied | `negotiation.ts:106-125` (`reservation_spread_pct`), `:140-159` (`initial_concession_pct`), `:176-183` (`per_round_concession_pct`) | source-verified | Pass |
| 14-day expiry closes/resets offer | `negotiation.ts:203-207,251-266,283-288,396-417`; `financial-lifecycle.ts:210-230` emits `NEGOTIATION_EXPIRED` | source-verified | Pass (session-level) |
| Missed deadline observable/recoverable | Notice + `get_negotiation_status` exposure; no proactive `namedDeadlines` entry | source-verified | Partial → LAND-10 |

## Full trace

- **Public tool/action + exact schema** — `open_negotiation` (`profileId='neg-landlord-standard'` or `counterpartyKind='landlord'`, `subjectKind='lease'`), `make_negotiation_offer` (`sessionId`, `priceCents`, `quantity`, `unit`), `get_negotiation_status` (`sessionId`).
- **Registration/availability predicate** — `advanced-systems.ts:119,284,397` orders 109/119/120, all phase `*`; registered once via `advanced-systems.ts:1820-1841`; `registry.ts:187`.
- **Handler** — `openNegotiationTool.invoke` (`:293-393`) derives fair price from engine mark (`catalogSubjectMarkCents` at `:80-108`), ignores caller `fairPriceCents`/`relationshipScore` (`:349-358`); `makeNegotiationOfferTool.invoke` (`:406-481`) reloads profile by `session.counterpartyKind` (`:414-417`).
- **Engine mutation** — `createNegotiationSession` (`negotiation.ts:187-239`) persists hidden `reservationPriceCents`, `maxRounds`, `expiresYearIndex/Day`; `submitNegotiationOffer` (`:269-373`) appends farmer/counterparty offers and sets status `accepted`/`refused`/`expired`.
- **Scheduler/Night caller** — `financial-lifecycle.ts:211` calls `expireNegotiationSessions` each Night; notice `NEGOTIATION_EXPIRED` at `:222-229`.
- **Persisted state + invariants** — `state.negotiation.sessions` validated by `invariants-advanced-systems.ts:453-456` (`subjectKind` enum only).
- **Observation/alert** — `publicNegotiationSessions` (`advanced-systems-negotiation.ts:7-28`) publishes rounds/expiry/relationshipScore/offers; `get_observation` notices carry expiry.
- **Ledger/NAV settlement** — none for `subjectKind='lease'`; `settle_negotiated_sale` (`advanced-systems.ts:502-511`) accepts only `output`.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | **Partial** | Tools exposed; documented symbol missing |
| Reachable | Pass | No prerequisite |
| Executed | Pass | Rounds actually advance |
| Effective | **Partial** | 5 rounds/1%+1%/8%/14d live; 35% weight dead |
| Observable+recoverable | **Partial** | No proactive offer-expiry deadline |
| Settled+durable | Pass | Session persists across ticks |
| Repeatable+economical | Pass | A new session can be opened after lapse |

**Stage verdict: Partially functional** — round mechanics are the strongest part of the loop, but the advertised relationship weight is inert and the lease subject cannot settle.
