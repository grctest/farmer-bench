# Stage 3 — Standing as the gating credential, and buyer standing

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify `COUNTERPARTY` includes the co-op/buyer key, `get_reputation` reports buyer standing, `adjustNeighbourStanding` moves co-op standing through a bounded persisted delta, `counterpartyKind` classifies the co-op correctly, the contract handler reads standing-derived terms, and no caller can inject standing or premium arbitrarily.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-H1) |
| Observable and recoverable | Partial | source-verified (COOP-H1) |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_reputation` (required alias group `counterpartyId|counterparty_id|id`); `get_market_standing` (`domain: 'markets'`, action `get_market_standing`, `phase: '*'`) publishes raw `counterpartyStanding`; `deliver_to_coop` accepts caller `standing`/`premium`/`price` only as `ignoredArgs`.
- **Registration and availability predicate.** `communityToolEntries` (83, 84, 84.5) and `market-channels.ts#get_market_standing` (order 80); all admitted, no hidden prerequisite.
- **Handler.** `get_reputation('coop_contract')` → `getCounterpartyReputation(state, 'coop_contract')` (reputation store, seeded at opening). `get_reputation('neighbour:neighbour-coop')` → neighbour standing. `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID)` in `buyer-standing.ts` blends `counterpartyReputationMultipliers(...).score` with `marketSalePaths.counterpartyStanding[coop_contract]`, applies regulator compliance factor, computes `deliveryMissPenaltyCents` from `delivery_miss:` funds, and raises `BUYER_SUSPENDED` via `#buyerStandingBlock` when blacklisted/band-blacklisted.
- **Engine mutation.** `community.ts#adjustNeighbourStanding` clamps to `COMMUNITY_MIN/MAX_STANDING` (0..100), rounds delta, stamps interaction day/year; `reputation.ts#adjustReputation` bounds to `REPUTATION_MIN/MAX_SCORE`. Writers on co-op path: delivery (+2 neighbour + community reputation via `mirrorNeighbourStanding`), call default (−10 neighbour + −10 `coopContract`), failure (−15 both), departure (−5 neighbour only), missed delivery (delivery store only).
- **Scheduler/Night caller.** `market-system.ts#applyDeliveryWindowMisses`; `lending-night.ts#settlementSweepsNight` → coop default/failure.
- **Persisted state and invariants.** `state.neighbours[].standing`, `state.extendedSystems.reputation`, `state.extendedSystems.marketSalePaths.counterpartyStanding`, `state.programsState.funds['delivery_miss:…']`.
- **Observation/alert.** `observe.ts#buildObservation` `coop.standing`/`band` (blended buyer score); `get_community` neighbour band; `observe-alerts.ts` maps `COOP_CALL_DEFAULT`/`DEFERRAL_CAP_REACHED` → enabling tools.
- **Ledger/NAV settlement.** Standing affects premium (neighbour band) and buyer suspension (`getBuyerStanding` blacklist); no caller-supplied multiplier reaches cash — ignored args are echoed.
- **Exact source symbols.** `reputation.ts#COUNTERPARTY` (`coopContract: 'coop_contract'`), `#getCounterpartyReputation`, `#adjustReputation`, `#recordCommunityReputation`; `community.ts#adjustNeighbourStanding`, `#communityStandingBand`; `negotiation.ts#counterpartyKind`; `buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`, `#standingKeyForBuyer`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `COUNTERPARTY` includes co-op/buyer key | source-verified | `reputation.ts#COUNTERPARTY.coop = 'coop'`, `.coopContract = 'coop_contract'`; pre-seeded via `Object.values(COUNTERPARTY)` | Confirmed |
| `get_reputation` reports buyer standing | source-verified | `communityToolEntries` order 83; non-neighbour branch returns reputation-record score/band | Confirmed (reputation store only) |
| `adjustNeighbourStanding` bounded persisted delta | source-verified | `community.ts#adjustNeighbourStanding` clamp + stamp; `assertStateInvariants` | Confirmed |
| `counterpartyKind` classifies co-op correctly | source-verified | `negotiation.ts#counterpartyKind` lines 32–39 `coop_buyer` | Confirmed |
| Contract handler reads standing-derived terms | source-verified | `deliver_to_coop` premium band gate + `#buyerStandingBlock` | Confirmed (premium) / partial (terms) |
| No caller injection of standing/premium | source-verified | `ignoredArgs` for `standing`/`premium`/`price`/`priceCentsPerBu`; state-derived quote | Confirmed |

## Findings

- COOP-H1 (High) — three stores; `get_reputation`/buyer tools do not report the premium credential; missed delivery moves only the delivery store.
- COOP-M4 (Medium) — missed delivery is not a co-op default and does not move the premium gate.

## Verdict

**Partially functional.** All symbols are live and caller injection is blocked, but the gating credential is not the one the agent reads, so standing-based reasoning is unreliable.
