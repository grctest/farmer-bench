# Verification - pollination-service apiary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## What was verified

- `manageApiaryContracts` handles `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` (`registry-apiary-contracts.ts:229-318`).
- `invokeApiaryTool` routes `cancel_contract` (`apiary.ts:23`).
- `activePollinationContractColonyIds` (`bees.ts:751`), `pollinationFactor` (`690`), `pollinationSensitivity` (`655`), `calibratedPollinationFeeCentsPerHive` (`calibrated-livestock.ts:420`), `assertApiaryContracts` (`invariants-livestock.ts:523`) exist and have live callers.
- Accept posts the deposit as `cash`/`custom_work` income and cancel reverses nothing.
- After cancel, the duplicate guards no longer see the contract.

## What was not verified

- No `bun test`, dispatcher probe, check chain, model provider or lat CLI was run.
- The mint loop is proven from source flow, not by executing the dispatcher; a runtime probe was not authorized.
- Profitability of pollination service was not measured.

## rg queries used

- `export function (activePollinationContractColonyIds|pollinationFactor|pollinationSensitivity|calibratedPollinationFeeCentsPerHive|assertApiaryContracts|manageApiaryContracts|invokeApiaryTool|driftExposureForPlacement)`
- `cancel_contract|accept_contract|inspect_contracts|offers` in `registry-apiary-contracts.ts`
- `apiaryContracts|settlementKind|fulfilledColonies|booking-fee|bookingFee`
- `custom_work` in `engine/ledger.ts`

## Evidence summary

| Claim | Class |
|-------|-------|
| Contract actions exposed and routed | source-verified |
| Colony reservation reads accepted in-window contracts | source-verified |
| Fee is calibrated, caller-independent | source-verified |
| Deposit posted as income and not reversed on cancel | source-verified |
| Same offer re-acceptable after cancel | source-verified |
| Runtime mint | not re-probed |
