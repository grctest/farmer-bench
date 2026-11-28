# Stage 2 — Best and worst relations and lease assignment

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `landlordStandingDelta` rewards paid/fulfilled duties | `src/farmbench/engine/lease-shared.ts:21-32` | source-verified |
| `leaseRentMultiplier` keyed by landlord score | `src/farmbench/engine/lease-engine.ts:609-619` | source-verified |
| `negotiate_lease` discount only when score ≥ 65 | `src/farmbench/tools/registry/community.ts:1468-1474` | source-verified |
| Renewal reads `landlordReputationKey` | `src/farmbench/engine/lease-engine.ts:1189+` | source-verified |
| `counterpartyKind` landlord classification | `src/farmbench/engine/negotiation.ts:51-56` | source-verified |

## Complete trace

- Best/worst path: timely rent + conservation fulfilment → standing gain; breach/late → loss (`landlordStandingDelta`). Rent multiplier and renewal terms consume the persisted score (`lease-engine.ts:609-640`).
- Negotiation path: `open_negotiation` uses generic `landlord` score (`advanced-systems.ts:383-385`), so a poor named-lessor relationship does not worsen the opening negotiation (LD-01).
- Assignment: `ORG_OWNER_ID` binding check in `negotiate_lease` (`:1439-1452`) and lease tools.
- Persisted state/NAV: `scoring.ts:426` prices named standing.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing moves lease terms — yes for renewal/renegotiation; negotiation root still generic (LD-01).
- `neg-landlord-standard` selected by `profileId`/`counterparty_kind` (`advanced-systems.ts:319-325`).
- Poor relationship produces worse terms in lease path but not at negotiation open.

## Findings raised here

- LD-01 (High).
