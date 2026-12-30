# 11 — Standing and reputation

## Scope

Whether the contract changes neighbour standing (50) or buyer reputation; `COUNTERPARTY` classification; live callers for any standing move.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Counterparty key | `src/farmbench/engine/reputation.ts#COUNTERPARTY.beekeeper = 'beekeeper'` | source-verified |
| Trusted threshold (new) | `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85` used by `#reputationBand` | source-verified |
| Delivery standing move | `createApiarySystem` ~2110: `postCustomWorkStanding(state, COUNTERPARTY.beekeeper, nearestBeekeeper.id, min(5, newlyDelivered.length*2), 'pollination contract delivered', clock)` | source-verified |
| Neighbour standing mirror | `src/farmbench/engine/community.ts#postCustomWorkStanding` → `adjustReputation` + `adjustNeighbourStanding` | source-verified |
| Only on delivery | `newlyDelivered` requires `status === 'settled' && pollinationDelivered === true && previous accepted` | source-verified |
| Booking-only / cancel | no standing hit or gain (no branch) | source-verified |
| Buyer standing derivation | `src/farmbench/engine/specialty-contracts.ts#derivedApiaryBuyerStanding` → `buyerStanding` (deliveredContracts/missedContracts/residue) written via `withDerivedApiaryStanding` | source-verified |
| Spray fallout standing hit | `beekeeperHit` from `beekeeperFallout` → `recordNeighbourComplaint` + `BEEKEEPER_FALLOUT` notice | source-verified |
| Identity on contract | `counterpartyId: 'neighbour-apiary'`, `counterpartyName: 'Willow Creek Apiary'` from state neighbour | source-verified |

## Trace

On a settled delivery (`fulfilledColonies > 0`), `createApiarySystem` boosts both the `beekeeper` counterparty reputation and the `neighbour-apiary` neighbour standing (by up to +5 per settlement), via a live caller. A missed/booking-only contract does not move those scores; it does lower the derived apiary buyer standing (missedContracts) which the honey buyer channel reads. Bloom spray without coordination produces a beekeeper complaint and standing hit. No caller-supplied standing argument exists.

## Verdict

**Functional.** Standing/reputation moves are live, derived from persisted settlement truth, and classified under `COUNTERPARTY.beekeeper`.

## Findings

- No new finding; note standing gain is driven by delivery even when the contract is `internal` (no fee), which is consistent with the internal model but means neighbour standing can rise from a free internal service.
