# The roll cancel force majeure farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** All three decision helpers have live tool callers; roll and cancel fees are charged to cash from the single calibrated `CONTRACT_FEE_BANDS` source; the force-majeure claim is evidence-gated from state rather than caller booleans. Open gaps: the relief claim itself posts no fee at grant time (cash moves only at Night reconciliation), there is no committed seed-1 reference for the three actions, and out-of-band caller fee overrides are reported rather than rejected. One older finding — a duplicated fee-band menu — is now resolved.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `marketing-channels#Forward contracts and collections`, `compliance-trade#Documents and label constraints`, `events-markets#Events`, `finance#Night settlement`, `tools#Observations`. Persona: fixed seed `--seed 1`, sign a forward, roll it, cancel another at spot buyback, file force-majeure with and without evidence, verify each fee leaves cash.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model and no dispatcher run; no runtime cash delta claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Contract state/fee bands readable via `get_contract_terms`; no dedicated observation slice. |
| 2. Outcome helpers | [stage-2-outcome-helpers.md](stage-2-outcome-helpers.md) | All three helpers have live tool callers. |
| 3. Fee bands | [stage-3-fee-bands.md](stage-3-fee-bands.md) | Single calibrated source consumed and charged to cash; mirrored-menu finding resolved. |
| 4. Roll | [stage-4-roll.md](stage-4-roll.md) | Re-prices from engine spot and pays the published fee. |
| 5. Cancel | [stage-5-cancel.md](stage-5-cancel.md) | Buyback at spot + shortfall adder; net posted to cash. |
| 6. Force majeure | [stage-6-force-majeure.md](stage-6-force-majeure.md) | Evidence gate live; caller booleans ignored; cash deferred. |
| 7. Dispatcher probe | [stage-7-dispatcher-probe.md](stage-7-dispatcher-probe.md) | No dispatcher probe run; no runtime result claimed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/payable effects; no relief reference case. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Open F-01/F-03/F-04/F-05, resolved F-02, with symbol-level fixes. |

## Cross-cutting source facts (source-verified)

- Tools: `roll_forward_contract` (`tools/registry/advanced-systems.ts:1000`), `cancel_forward_contract` (`:1147`), `claim_force_majeure` (`:1292`), registered via `advancedSystemsToolEntries` (`:1918-1925`) and `tools/registry.ts:199-201`.
- Helpers: `contractRollOutcome` (`engine/marketing-contracts.ts:1397`) called at `advanced-systems.ts:1046`; `contractCancelOutcome` (`:1463`) at `:1186`; `forceMajeureClaimStatus` (`:1530`) at `:1328` (also `quotes.ts:667`).
- Bands: `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37`); midpoint helpers (`:55-125`); `contractFeeBandMenu` (`marketing-contracts.ts:51-83`) now projects those helpers.
- Night relief: `settleDueForwardContracts` (`marketing-contracts.ts:945-1004`) posts `forceMajeureReconciliationCents` for `status:'relieved'`.
- Read tool: `get_contract_terms` (`tools/registry/quotes.ts:642-686`) exposes `feeBands: contractFeeBandMenu()` and enabling tools.
