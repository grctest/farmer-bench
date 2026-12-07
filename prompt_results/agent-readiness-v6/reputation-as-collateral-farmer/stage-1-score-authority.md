# Stage 1 - Score authority

Every multiplier must derive from persisted reputation events, never a caller label.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `get_reputation` is registered at `src/farmbench/tools/registry/community.ts:402` with `phase: '*'`; standing also reaches sale, consultation and credit tools. | source-verified |
| Reachable | Pass | `get_reputation` needs no enabling state; `adjustReputation` is called by settlement and default paths. | source-verified |
| Executed | Pass | `adjustReputation` writes one bounded counterparty record at `src/farmbench/engine/reputation.ts:205`. | source-verified |
| Effective | Pass | `counterpartyReputationMultipliers` reads the persisted score at `src/farmbench/engine/reputation.ts:189`; `getBuyerStanding` consumes it at `src/farmbench/engine/buyer-standing.ts:100`. | source-verified |
| Observable/recoverable | Pass | `get_reputation` returns score, band, defaults, violations and last reason at `src/farmbench/tools/registry/community.ts:449`. | source-verified |
| Settled/durable | Pass | `ReputationState.counterparties` is persisted state and is checked by `src/farmbench/engine/state/invariants-community.ts:214`. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `get_reputation { counterpartyId?, counterparty_id?, id? }` at `src/farmbench/tools/registry/community.ts:406`.
- Registration/availability: community entry order 83, `phase: '*'` (`community.ts:402`).
- Handler: read-only report of `reputationReport(state)` and optional single record (`community.ts:412`).
- Engine mutation: `adjustReputation` clamps to 0..100 and rounds the delta (`reputation.ts:205-253`); `recordSaleReputation` adds +1/+2 (`reputation.ts:256-263`); `recordDefaultReputation` subtracts 25/30 (`reputation.ts:266-278`).
- Scheduler/Night caller: `recordBuyerSale` from spot settlement at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:745`; consultation reply settlement at `src/farmbench/engine/consultation.ts:527`; loan default at `src/farmbench/engine/credit.ts:540`.
- Persisted state/invariants: `state.reputation.counterparties` (`src/farmbench/engine/state/types.ts:310`) bounded by `invariants-community.ts:214`.
- Observation/alert: `get_reputation` and `src/farmbench/engine/observe-views.ts:785` elevator standing.
- Ledger/NAV: reputation itself is not valued into NAV (`reputation.ts:6-7`); it changes sale prices through `src/farmbench/engine/market-system.ts:1321-1342`.
- Source symbol: `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** No caller-supplied score, band or multiplier is accepted by the authority. Runtime not re-probed.
