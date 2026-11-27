# Stage 3 — Standing as the gating credential, and reputation

Persona question: is landlord standing a bounded, persisted, state-only credential that changes terms and reaches NAV?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| `get_reputation` reports landlord standing | `community.ts:99-133`, `reputation.ts:226-255` (`reputationReport`) | source-verified | Pass |
| `COUNTERPARTY.landlord` is the key the negotiation handler reads | `advanced-systems.ts:348` reads `getBuyerStanding`, not `COUNTERPARTY.landlord`; `buyer-standing.ts:46-59` blends `marketSalePaths.counterpartyStanding` | source-verified | **Fail → LAND-06** |
| Bounded and persisted | `reputation.ts:38-40,51-58,269-275`; `adjustReputation` at `:119-151`; `invariants-community.ts` | source-verified | Pass |
| Changes terms within a published band | `negotiation.ts:104-125` uses hardcoded `relationshipFactor = 1-(score-50)/200` floor 0.25; profile's `relationship_weight_pct` never read | source-verified | **Fail → LAND-03** |
| No caller-injectable standing | `advanced-systems.ts:349-358` echoes `relationshipScore`/`fairPriceCents` in `ignoredArgs`; `land-auctions.ts:601-604` reads state score | source-verified | Pass |
| Standing reaches NAV through scoring | `scoring.ts:366-377` prices only `state.neighbours[].standing`; no `reputation`/`counterparty` term in `environmentalQualityBreakdown` (`:418-435`) | source-verified | **Fail → LAND-02** |

## Full trace

- **Public tool/action + exact schema** — `get_reputation` (schema `counterpartyId`/`counterparty_id`/`id`), `get_observation` (read-only view), `open_negotiation` (`relationshipScore` present in fallback schema but ignored).
- **Registration/availability predicate** — `community.ts:95-135`, phase `*`; `registry.ts:182`.
- **Handler** — `get_reputation` returns `getCounterpartyReputation` for a supplied id (falls back to 50 for unseen keys, `reputation.ts:84-100`). `open_negotiation` resolves standing through `getBuyerStanding` (`buyer-standing.ts:42`), which averages reputation with an unrelated delivery-standing seam when present (`:50-59`).
- **Engine mutation** — `adjustReputation` (`reputation.ts:119`) increments `defaults` when the reason contains "default", `violations` on negative deltas, and stamps `lastUpdateYearIndex`/`lastUpdateDay`.
- **Scheduler/Night caller** — `renewLeasesOnNoticeDay` credits `lease:<id>` (`lease-engine.ts:1184-1199`); `recordDefaultReputation` (`reputation.ts:164-176`) is a sale-side helper.
- **Persisted state + invariants** — `state.reputation.counterparties`; records validated in `invariants-community.ts`; bounded score clamp at `reputation.ts:269-275`.
- **Observation/alert** — `observe.ts:1371,1801`; `get_reputation` is the narrow public read.
- **Ledger/NAV settlement** — none: `scoring.ts` has no landlord standing bucket. Lease rent liability is audited (`scoring.ts:984-1010`) but standing is not priced.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Reputation read exposed |
| Reachable | Pass | phase `*`, no prerequisite |
| Executed | Pass | Standing updates mutate state |
| Effective | **Fail** | Wrong key in negotiation, dead weight in profile, no NAV bucket |
| Observable+recoverable | Pass | Score/band/defaults/violations visible |
| Settled+durable | Pass | Persisted and bounded |
| Repeatable+economical | Pass | — |

**Stage verdict: Partially functional** — standing is a real bounded state field, but it is not the coherent gating credential the persona expects.
