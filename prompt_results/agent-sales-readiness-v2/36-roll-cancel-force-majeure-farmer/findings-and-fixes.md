# Findings and fixes — roll cancel force majeure farmer

All findings are **source-verified**; no runtime probe was completed in this audit.

## F-01 — Claim grants no immediate fee or cash effect — Low

`claim_force_majeure` (`tools/registry/advanced-systems.ts:1289-1380`) changes contract status to `relieved` but posts no fee and no cash; the only money effect is the Night reconciliation (`engine/marketing-contracts.ts:945-1004`). The 25,000c fee belongs to a different tool (`appeal_contract_default`, `market-channels.ts:180`).
**Fix:** echo `cashEffectCents:0`, `feeCents:0`, `reconciliationPending:true` in the claim result so the agent knows the outcome is deferred.

## F-02 — Duplicated fee-band menu — Low

`contractFeeBandMenu` (`marketing-contracts.ts:50-81`) mirrors `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-45`) into a second object.
**Fix:** make the menu a projection of `CONTRACT_FEE_BANDS` so there is one authority.

## F-03 — No seed-1 reference for the three actions — Medium

`docs/reference/scripted-year-baseline.json` has no roll/cancel/claim scenario.
**Fix:** add `contract_relief_actions` asserting fee cash deltas, `CLAIM_DENIED`/`OK`, and the Night `FORCE_MAJEURE_RECONCILIATION` notice.

## F-04 — Fee/claim prerequisites are not in observation — Low

`buildObservation` (`engine/observe.ts:2280`) has no contract-action slice with fee bands or evidence requirements.
**Fix:** add `contractActions` with `rollFeeCentsPerBu`, `cancelFeeBandCents`, `claimEvidenceRequired` and `enablingTool`.

## F-05 — Caller fee overrides are reported, not hard-rejected — Low

`contractRollOutcome` (`marketing-contracts.ts:1418-1433`) and `contractCancelOutcome` (`:1486-1500`) set `ignoredFeeOverride:true` for out-of-band values instead of returning an error. Cash is safe because the published midpoint is used.
**Fix:** return `VALIDATION_ERROR` with the published band in `data` when a caller fee is out of band, for consistency with the spot price rejection (`markets-tool-sell-spot.ts:187-199`).

## Confirmed working (no fix required)

- `contractRollOutcome` (`marketing-contracts.ts:1397-1446`) is live at `advanced-systems.ts:1046`; `contractCancelOutcome` (`:1463-1516`) at `:1186`; `forceMajeureClaimStatus` (`:1530-1555`) at `:1328` (also `:257` and `quotes.ts:667`).
- `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) is consumed by roll/cancel outcomes and the signing helpers (`marketing-contracts.ts:4,56-81,602,1414,1480`).
- Roll charges the published fee to cash and re-prices from the engine spot (`advanced-systems.ts:1061-1109`).
- Cancel prices the buyback from engine spot plus the 15c/u shortfall adder and posts the net to cash (`:1186-1240`).
- Force majeure ignores caller booleans, reads state evidence, denies without it and grants with it (`:1315-1368`); Night posts real reconciliation cash (`marketing-contracts.ts:945-1004`).
- All three tools are registered (`advanced-systems.ts:1918-1925`, `tools/registry.ts:199-201`).

## Fix order

1. F-03 — reference-prove the three actions.
2. F-01/F-04 — disclose deferred cash and prerequisites to the agent.
3. F-02/F-05 — single-source bands and consistent caller rejection.
