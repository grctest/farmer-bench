# Verification: processor

## Fixed evidence setup

- Seed: 42; ruleset: current; opening scenario: "standard diversified farm"; horizon: 365 days.
- Runtime behaviour: **not re-probed** (no dispatcher probe, no `bun test`, no full check chain, no live model, no lat CLI).

## Verified from source

- `COUNTERPARTY.processor` and seeding: `src/farmbench/engine/reputation.ts:18-42`, `:483-491`.
- Processor key helpers and writers: `src/farmbench/engine/reputation.ts:312-345`, `:404-417`.
- Buyer-standing authority: `src/farmbench/engine/buyer-standing.ts:38-54`, `:82-91`, `:100-145`.
- Delivery outlet: `src/farmbench/tools/registry/markets.ts:1301-1326`, `:1712-1727`, `:1757-1798`.
- Clawback writer: `src/farmbench/tools/registry/programs.ts:1258-1283`.
- Observation: `src/farmbench/engine/observe-views.ts:1491-1511`, `:3699-3708`.
- Invariants: `src/farmbench/engine/state/invariants-community.ts:197-198`.

## Not verified

- No run executed; no dispatcher success claimed.
- Second-season persistence and 365-day terminal state not probed.
- Actual processor catalog id for the opening scenario was not resolved (the code path handles an absent id by falling back to the base key).

## Queries used

- `grep` for `processorReputationKey|resolveProcessorReputationKey|recordProcessorStanding|recordWelfareReputation|getProcessorReputationScore`
- `grep` for `getBuyerStanding|buyerStandingKey|regulatorComplianceFactor`
- `grep` for `send_to_processing|livestockSaleGate|postEvasionFine`
- direct reads of the files cited.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Findings summary

Critical 0 · High 0 · Medium 0 · Low 4.
