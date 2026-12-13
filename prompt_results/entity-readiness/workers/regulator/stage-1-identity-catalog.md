# Stage 1 - Identity and catalog

Question: is `regulator` a real catalog id or reputation key with persisted state, rather than a hard-coded display name?

## Verdict

Fully functional. The counterparty key exists, is pre-seeded at opening, is exposed by the public read tool and observation, and is persisted inside the hashed farm state.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Regulator counterparty key exists | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`regulator: 'regulator'`, line 37) | source-verified | Pass |
| Key is a member of the closed counterparty union | `src/farmbench/engine/reputation.ts#ReputationCounterparty` | source-verified | Pass |
| Seeded at opening (not lazily invented) | `src/farmbench/engine/scenario.ts#buildStartingState` lines 806-810 (`createReputationState([...Object.values(COUNTERPARTY), NAMED_LANDLORD_ID, ...neighbour keys])`) | source-verified | Pass |
| Neutral persisted record | `src/farmbench/engine/reputation.ts#defaultCounterpartyReputation` (score 50, defaults 0, violations 0) | source-verified | Pass |
| Persisted state shape | `src/farmbench/engine/state/community-state.ts#ReputationState` / `#CounterpartyReputationState`; carried as `FarmState.reputation` | source-verified | Pass |
| Public discovery surface | `src/farmbench/tools/registry/community.ts#communityToolEntries` (`get_reputation`, order 83, phase `*`) | source-verified | Pass |
| Observation surface | `src/farmbench/engine/observe-views.ts#buildObservationTail` line 5159 (`regulatorStanding: regulatorStandingView(state)`); `src/farmbench/engine/observe.ts#Observation.regulatorStanding` lines 2430-2437, emitted at 3880-3882 | source-verified | Pass |
| Neighbour catalog membership | `src/farmbench/catalog/data/community/neighbours.json` has kinds farm/beekeeper/water_body/town/food_bank/coop - regulator is not a neighbour | source-verified | Intended: regulator is a counterparty, not a neighbour |
| Landlord catalog membership | `src/farmbench/catalog/data/community/landlords.json` lists only `landlord-hansen` | source-verified | Intended: separate identity space |

## Trace

`regulator` is one of sixteen well-known keys in `COUNTERPARTY` (`reputation.ts:18-42`) and is not a neighbour or landlord row. `buildStartingState` seeds it through `createReputationState`, which maps every supplied id to `defaultCounterpartyReputation()` (`reputation.ts:132-141, 533-541`). The record is a plain serializable object inside `FarmState.reputation.counterparties`, so it is included in canonical hashing and snapshots and survives reload. `get_reputation({counterpartyId: 'regulator'})` returns the record plus its band (`community.ts:460-469`), and every observation carries a `regulatorStanding` projection with `id`, `score`, `band`, `filings`, `openViolations` and `nextEnablingTool` (`reputation.ts:507-530`).

The display name is not hard-coded anywhere in state: the id is the key and the band is derived from the score by `reputationBand` (`reputation.ts:99-106`).

## Findings

None at this stage.
