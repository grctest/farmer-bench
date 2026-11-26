# Stage 2 — Best and worst relations and lease assignment

Persona question: do high standing/timely rent/conservation respect earn better terms, and do late payment/breaches/hostile renegotiation earn worse ones?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| `negotiationToolEntries` exposes the negotiation path | No such export; real export `advanced-systems.ts:1820` (`advancedSystemsToolEntries`) includes `open_negotiation`, `make_negotiation_offer` | source-verified | **Fail → LAND-13** |
| `neg-landlord-standard` is the profile selected | `catalog/data/negotiation/profiles.json:35-48`; resolved by `id` or `counterparty_kind==='landlord'` at `advanced-systems.ts:298-301`; re-offer profile by `session.counterpartyKind` at `:414-417` | source-verified | Pass |
| Standing shifts negotiation terms | `advanced-systems.ts:348` (`getBuyerStanding(state, counterpartyId).score`), `buyer-standing.ts:42-80`, `negotiation.ts:104-125` (`relationshipFactor`) | source-verified | Partial → LAND-03, LAND-06 |
| Standing shifts renewal/rent terms | `lease-engine.ts:1184-1187` reads `reputation['lease:<leaseId>']`, not `'landlord'`; `lease-engine.ts:585-613` | source-verified | **Fail → LAND-02** |
| Poor relationship → worse rent/refusal | `community.ts:757-785` (`negotiate_lease` refuses when score < 65); `land-auctions.ts:601-653` (`request_rent_renegotiation` refuses below floor) | source-verified | Partial (two disjoint paths) |
| Late payment degrades standing | `obligations-night.ts:297-306` sets only `paymentFailureCandidate`; `lending-night.ts:152-175` sets `finance.mandatoryPaymentFailure`; no `adjustReputation` | source-verified | **Fail → LAND-09** |
| Conservation breach degrades standing | No lease-level breach-to-standing path; `programs.ts:512-535` `crpEnrollmentEffects` is barrel-only | source-verified | **Fail → LAND-07** |

## Full trace

- **Public tool/action + exact schema** — `open_negotiation` / `make_negotiation_offer` (schemas in `input-schema-fallbacks.json` include `counterpartyKind`, `profileId`, `sessionId`, `priceCents`); `negotiate_lease` (`community.ts:725`, schema keys `leaseId`/`lease_id`); `request_rent_renegotiation` (`land-auctions.ts:567`, schema keys `leaseId`, `proposedRentCents`, `proposedRentCentsPerAcre`).
- **Registration/availability predicate** — all four are phase `M/A/E` or `*`, no state predicate; single registrations in `registry.ts:157,182,186,187`.
- **Handler** — `open_negotiation` seeds relationship from `getBuyerStanding` (`advanced-systems.ts:348`), not from `getCounterpartyReputation(state, COUNTERPARTY.landlord)`. `negotiate_lease` reads literal `'landlord'` (`community.ts:757`) and grants a discount only when `score >= 65` (`:758-759`).
- **Engine mutation** — negotiation sessions persisted at `advanced-systems.ts:373-383`; lease rent mutated by `withLeaseAnnualRent` (`lease-engine.ts:222-237`) in both renegotiation tools; standing adjusted by `adjustReputation(state,'landlord',±1/±2,...)` at `community.ts:763,807` and `land-auctions.ts:629,671`.
- **Scheduler/Night caller** — `renewLeasesOnNoticeDay` (`lease-engine.ts:1157-1256`) called each Night by `finance-system.ts:137` → `lending-night.ts:94-129`. It credits `landlordStandingDelta` to `lease:<leaseId>` (`lease-engine.ts:1184-1199`), a different key.
- **Persisted state + invariants** — `state.reputation.counterparties` (bounded), `state.leases.agreements`, `state.landAuctions.renegotiations` validated by `invariants-sensing-marketing-water.ts:423-507`.
- **Observation/alert** — `get_negotiation_status` (`advanced-systems.ts:119-144`) publishes `relationshipScore`; `get_reputation` publishes standing.
- **Ledger/NAV settlement** — rent changes only affect future installments; no immediate ledger entry. Standing does not reach NAV (see stage 3).
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | **Partial** | Tools exposed; advertised symbol absent (LAND-13) |
| Reachable | Pass | All handlers reachable from opening state |
| Executed | Pass | Sessions/standing/lease rent actually mutate |
| Effective | **Fail** | Standing is split across two keys; late payment has no standing effect (LAND-02/09) |
| Observable+recoverable | Pass | Scores and refusal codes are returned |
| Settled+durable | Pass | Persisted in reputation/lease seams |
| Repeatable+economical | **Partial** | Repeatable, but divergence compounds across cycles |

**Stage verdict: Partially functional** — refusal exists on two paths, but "best/worst relation" is not a single coherent simulator.
