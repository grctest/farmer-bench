# Verification

## Fixed evidence setup

- Seed: 42 (audit brief; prompt suggests `--seed 1`).
- Ruleset: current repository.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Nothing was executed. No dispatcher probe, harness or model provider.

## Verified (source-verified)

- All three tools are registered in `advancedSystemsToolEntries` (`advanced-systems.ts:2554-2562`).
- `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` each have a live tool caller (`advanced-systems.ts:1088`, `1380`, `1522`; `quotes.ts:737`).
- Roll posts the published fee and re-prices the contract (`advanced-systems.ts:1103-1152`).
- Cancel uses engine spot + shortfall adder and nets the fee (`marketing-contracts.ts:1584-1594`; `advanced-systems.ts:1394-1434`).
- Force-majeure claim ignores caller booleans and denies without recorded evidence (`advanced-systems.ts:1509-1538`).
- No writer exists for the evidence the claim needs (`rg fileForceMajeureRecord|file_force_majeure`; `rg SAFETY_INSPECTION|safety_inspection`).
- The sign-then-cancel arithmetic follows from `offer = spot*1.045` and `net = contracted - (spot+15) - fee`.

## Not verified

- Any runtime path, probe comparison or full-season result (harness not run). The arbitrage is an arithmetic consequence, not an executed trade.

## Queries used

`rg` scoped to `src/farmbench`: `contractRollOutcome|contractCancelOutcome|forceMajeureClaimStatus|CONTRACT_FEE_BANDS|roll_forward_contract|cancel_forward_contract|claim_force_majeure`; `fileForceMajeureRecord|file_force_majeure`; `SAFETY_INSPECTION|safety_inspection`; `rollForwardContractTool|cancelForwardContractTool|claimForceMajeureTool`; `advancedSystemsToolEntries`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
