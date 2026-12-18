# Stage 11 - Standing and reputation

**Gate (Effective):** the contract's standing/reputation effects are real and correctly attributed - the apiary is treated as a beekeeper counterparty where relevant, and any standing move has a live caller rather than being cosmetic.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Beekeeper counterparty key exists | `COUNTERPARTY.beekeeper = 'beekeeper'` (`src/farmbench/engine/reputation.ts:33`), seeded at 50 for every counterparty at run creation (`src/farmbench/engine/scenario.ts:810-816`) | source-verified |
| Neighbour standing starts at 50 | Catalog `standing: 50` (`src/farmbench/catalog/data/community/neighbours.json:37`), clamped by `createNeighbourState` (`src/farmbench/engine/community.ts:228`) | source-verified |
| Delivered contracts move both graphs | `postCustomWorkStanding(state, COUNTERPARTY.beekeeper, nearestBeekeeper.id, min(5, delivered*2), ...)` in the apiary tick (`src/farmbench/engine/bees.ts:1952-1965`), which adjusts counterparty reputation and neighbour standing (`src/farmbench/engine/community.ts:749-765`) | source-verified |
| Only delivered contracts move standing | `newlyDelivered` requires `pollinationDelivered === true` (`src/farmbench/engine/bees.ts:1884-1889`); booking-only settlements do not move it | source-verified |
| Bloom-spray fallout moves standing down | Drift at bloom without coordination records complaints on the beekeeper (`src/farmbench/engine/bees.ts:1240`, `:1967-1981`; `-12` default complaint delta in `src/farmbench/engine/community.ts:825-828`) | source-verified |
| No cosmetic-only standing writer | The settlement caller is live in the apiary tick; the counterparty graph is read by community/counterparty readouts and generic neighbour trade pricing (`getCounterpartyReputation`, `trade_with_neighbour`), but not by apiary or honey pricing | source-verified |
| Buyer standing counts fulfilment honestly | `derivedApiaryBuyerStanding` counts **every settled contract** as `deliveredContracts` (`src/farmbench/engine/specialty-contracts.ts:139-148`), including booking-only settlements with `pollinationDelivered === false`; `missedContracts` requires an accepted contract with `endDay < clock.day` in the same year, which settlement at `endDay` Night makes unreachable (`:143-148`) | source-verified |
| Buyer standing feed is live | `withDerivedApiaryStanding` runs in the apiary tick (`src/farmbench/engine/bees.ts:1905-1909`) and `buyerStanding` prices honey channels (`src/farmbench/engine/apiary-quality.ts:549-601`) | source-verified |
| Counterparty classification | `counterpartyKind(COUNTERPARTY.beekeeper)` returns `'labour'`, not a distinct beekeeper/buyer kind (`src/farmbench/engine/negotiation.ts:58-65`) | source-verified |
| Reputation band authority | `REPUTATION_TRUSTED_MIN_SCORE = 85` is exported and drives `reputationBand` (`src/farmbench/engine/reputation.ts:89-100`) | source-verified |

## Trace

- **Public tool/action and exact schema:** no dedicated tool; standing moves inside `manage_bees` settlement (engine tick).
- **Registration and availability predicate:** apiary tick every phase when the apiary system is assembled (`src/farmbench/engine/systems.ts:130-140`, `:185-187`).
- **Handler:** `createApiarySystem` -> `postCustomWorkStanding` (`src/farmbench/engine/bees.ts:1952-1965`).
- **Engine mutation:** `reputation.counterparties.beekeeper` and `neighbours[neighbour-apiary].standing`.
- **Scheduler/Night caller:** Night apiary tick.
- **Persisted state and invariants:** reputation graph and neighbour standing; bounded 0..100.
- **Observation/alert:** neighbour standing in `projectExternalities`; counterparty list in observation; no standing-change notice.
- **Ledger/NAV settlement:** none directly (standing is not valued into NAV; see `src/farmbench/engine/reputation.ts:1-5`).
- **Exact source symbols:** `COUNTERPARTY`, `postCustomWorkStanding`, `adjustNeighbourStanding`, `recordNeighbourComplaint`, `derivedApiaryBuyerStanding`, `withDerivedApiaryStanding`, `counterpartyKind`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The contract does move both the `beekeeper` counterparty score and the Willow Creek standing through a live Night caller, and bloom-spray fallout can move them down. The effect is weakly consequential - neither score prices the pollination fee - and the derived apiary buyer standing, which prices honey sales, is not fulfilment-honest: a booking-only settlement that delivered nothing is counted as a delivered contract, and the missed-contract counter can never fire (BEE-M4). The beekeeper is also classified as generic `labour` rather than its own counterparty kind (BEE-L3).
