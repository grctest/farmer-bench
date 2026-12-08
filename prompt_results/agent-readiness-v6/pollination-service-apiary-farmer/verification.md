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

## Enhancement pass

Re-verified (source-verified, read-only):

- F100-03: `registry-apiary-contracts.ts:438-440` (deposit math), `:490-509` (cash debit / `custom_work` credit), `:304-306` (cancel deletes contract, no reversal), `:424-437` (feePosted guard), `:352-364` (DUPLICATE_YEAR guard), `engine/ledger.ts:84` (`custom_work` income), `engine/bees.ts:1650-1676` (deposit applied against settlement). Confirmed Critical.
- F100-04: cancel still deletes the record; `inspect_contracts` (`:229-235`) therefore cannot show it. Confirmed Low.
- Prior F100-02: `invokeApiaryTool` routes `cancel_contract` (`apiary.ts:20-26`). Resolved; the prompt note claiming it is still open is stale.
- New: cancel's seam filter (`:297-300`) removes seam records that carry `standPlanId`/`standId`/`waterCheckPassed`/`siteKind` written by `upsertApiarySeam` (`registry-apiary-upkeep.ts:84-113`), and accept only overwrites `fieldId` (`:477-489`).

Could not be re-verified: the runtime cash/income mint (no dispatcher probe authorized), pollination profitability, and whether a 365-day run reaches terminal state.

Queries used: `manageApiaryContracts`, `apiarySeams`, `apiaryContracts`, `lienSaleGuard`, `custom_work` in `engine/ledger.ts`, `activePollinationContractColonyIds`, `assertApiaryContracts`, `invokeApiaryTool`.

Evidence-class summary: source-verified 2 confirmed + 1 new; committed-artifact 0; runtime-probed 0; historical 0.
