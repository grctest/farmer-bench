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

## Enhancement pass

Re-verified from current source (no runtime, no dispatcher probe, no lat CLI):

- PR-01: `processorReputationKey`/`resolveProcessorReputationKey` read a per-id key that `recordProcessorStanding` never writes (`src/farmbench/engine/reputation.ts:312-335`) - **confirmed**.
- PR-02: positive welfare delta is flat `+1`, poor welfare scales (`src/farmbench/engine/reputation.ts:404-417`) - **confirmed**.
- PR-03: **invalidated** - `elevatorScore` is a `number` (`src/farmbench/engine/observe-views.ts:785-787`), so the `!== undefined` guard at `:1491` can never hide processor terms; dead code only.
- PR-04: clawback writer still moves the processor key (`src/farmbench/tools/registry/programs.ts:1258-1266`) - **confirmed**, but documented as deliberate (`src/farmbench/engine/reputation.ts:306-311`).
- NEW-01: `send_to_processing` publishes a delta between blended and raw standing authorities (`src/farmbench/tools/registry/markets.ts:1789-1798`, `src/farmbench/engine/buyer-standing.ts:115-118`) - **new, Low**.

Queries/reads used: `recordProcessorStanding`, `recordWelfareReputation`, `processorReputationKey|resolveProcessorReputationKey|getProcessorReputationScore`, `elevatorScore !== undefined`, `send_to_processing`; direct reads of `engine/reputation.ts`, `engine/buyer-standing.ts`, `engine/observe-views.ts:1460-1518`, `tools/registry/markets.ts:1290-1870`, `tools/registry/programs.ts:1230-1300`, `engine/livestock-sale-gate.ts`.

Evidence-class summary: source-verified 4 (3 confirmed + 1 new); invalidated 1; committed-artifact 0; runtime-probed 0; historical 0. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if probed).
