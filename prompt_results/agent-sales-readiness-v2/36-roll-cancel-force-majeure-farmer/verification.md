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

## Enhancement pass

Re-verified against current source: tool registration (`advanced-systems.ts:2554-2577`), roll pricing and posting (`advanced-systems.ts:1039-1184`), cancel pricing and posting (`advanced-systems.ts:1338-1481`), claim gating (`advanced-systems.ts:1483-1574`), roll/cancel/claim helpers (`marketing-contracts.ts:1480-1638`), force-majeure filing (`marketing-contracts.ts:225-294`; `compliance.ts:750-861`), safety inspection (`safety.ts:230-360`; `labor.ts:2099-2214`), and the read-side claim preview (`quotes.ts:715-755`).

Corrected: F36-3 (Medium -> Low; the fee is returned in the tool result). Invalidated: F36-1 (the evidence tools exist). New: NEW-01 (HTA re-lock via roll). Confirmed: F36-2, F36-4 (canonical F34-1), F36-5.

Could not be re-verified: any executed trade, probe comparison or 365-day result; the arbitrage remains an arithmetic consequence (source arithmetic may prove an impossibility, never a runtime success). No dispatcher probe was authorized (runtime not re-probed).

Queries used in this pass: `contractRollOutcome|contractCancelOutcome|forceMajeureClaimStatus|CONTRACT_FEE_BANDS|roll_forward_contract|cancel_forward_contract|claim_force_majeure`, `fileForceMajeureRecord|file_force_majeure`, `SAFETY_INSPECTION_DONE|safety_inspection_done`, `completeSafetyInspection|scheduleSafetyInspection`, plus reads of `advanced-systems.ts`, `marketing-contracts.ts`, `calibrated-finance.ts`, `compliance.ts`, `safety.ts`, `labor.ts`, `quotes.ts` and `market-system.ts`.

Evidence-class summary for the pass: source-verified for every material claim; 0 committed-artifact, 0 runtime-probed, 0 historical.
