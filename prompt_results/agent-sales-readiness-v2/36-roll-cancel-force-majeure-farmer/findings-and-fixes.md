# Findings and fixes — roll cancel force majeure farmer (current-source re-run)

Severity: medium for missing committed evidence, low for deferred-cash disclosure, observation and caller-fee feedback. All findings **source-verified** unless labeled. Every claimed gap was re-opened against current `src/`; one previously claimed gap is now resolved.

## Open findings

### F-03 — No seed-1 reference for the three actions — Medium
`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios but no roll/cancel/claim case; the per-lens counterfactual asserts only a cash delta. **committed-artifact.**
**Fix:** add `contract_relief_actions` asserting fee cash deltas, `CLAIM_DENIED`/`OK`, and the Night `FORCE_MAJEURE_RECONCILIATION` notice.

### F-04 — Fee/claim prerequisites are only partially in observation — Low
`buildObservation` (`engine/observe.ts`) has no contract-action slice, but `get_contract_terms` (`tools/registry/quotes.ts:642-686`) now exposes `feeBands: contractFeeBandMenu()`, prospective roll/cancel enabling tools and a claim status — a partial fix over the older sweep. `claimEvidenceRequired` names are still not explicit.
**Fix:** add a small `contractActions` observation slice with `status`, `rollFeeCentsPerBu`, `cancelFeeBandCents`, `claimEvidenceRequired:['filed', 'inspectorSignoff'|'weatherRecord']` and `enablingTool`.

### F-01 — Claim grants no immediate fee or cash effect — Low
`claim_force_majeure` (`tools/registry/advanced-systems.ts:1292-1380`) changes contract status to `relieved` but posts no fee and no cash; the only money effect is Night reconciliation (`engine/marketing-contracts.ts:945-1004`). The 25,000c fee belongs to `appeal_contract_default` (`market-channels.ts:180`).
**Fix:** echo `cashEffectCents:0`, `feeCents:0`, `reconciliationPending:true` in the claim result.

### F-05 — Caller fee overrides are reported, not hard-rejected — Low
`contractRollOutcome` (`marketing-contracts.ts:1418-1433`) and `contractCancelOutcome` (`:1486-1500`) set `ignoredFeeOverride:true` for out-of-band values instead of returning an error. Cash is safe (published midpoint used).
**Fix:** return `VALIDATION_ERROR` with the published band in `data` when a caller fee is out of band, for consistency with spot price rejection (`markets-tool-sell-spot.ts:187-199`).

## Resolved since the earlier sweep (do not re-count)

- **F-02 — Duplicated fee-band menu — RESOLVED.** `contractFeeBandMenu` (`marketing-contracts.ts:51-83`) is now a projection of `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37`) through the midpoint helpers (`htaLockFeeCentsPerBu`, `htaRollFeeCentsPerBu`, etc., `calibrated-finance.ts:55-125`), imported at `marketing-contracts.ts:9-18`. No second hard-coded table remains. **source-verified.**

## Confirmed working (no fix required) — all source-verified

- `contractRollOutcome` (`marketing-contracts.ts:1397`) live at `advanced-systems.ts:1046`; `contractCancelOutcome` (`:1463`) at `:1186`; `forceMajeureClaimStatus` (`:1530`) at `:1328` (also `:257`, `quotes.ts:667`).
- `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37`) consumed by roll/cancel outcomes and signing helpers (`marketing-contracts.ts:4,56-81,602,1414,1480`).
- Roll charges the published fee to cash and re-prices from engine spot (`advanced-systems.ts:1061-1109`).
- Cancel prices buyback from engine spot plus the 15c/u shortfall adder and posts net to cash (`:1186-1240`).
- Force majeure ignores caller booleans, reads state evidence, denies without it and grants with it (`:1315-1368`); Night posts real reconciliation cash (`marketing-contracts.ts:945-1004`).
- All three tools registered (`advanced-systems.ts:1918-1925`, `tools/registry.ts:199-201`).

## Fix order

1. F-03 — reference-prove the three actions.
2. F-04 / F-01 — disclose prerequisites and deferred cash to the agent.
3. F-05 — consistent caller rejection (F-02 already resolved).
