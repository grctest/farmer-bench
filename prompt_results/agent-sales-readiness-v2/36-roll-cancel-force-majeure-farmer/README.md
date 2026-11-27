# The roll cancel force majeure farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** All three decision helpers have live tool callers, the roll and cancel fees are charged to cash from the published calibrated bands, and the force-majeure claim is evidence-gated from state rather than caller booleans. The gaps are that the relief claim itself posts no fee at grant time (cash moves only at Night reconciliation), and that `CONTRACT_FEE_BANDS` is mirrored in a second local fee menu that an agent could mistake for a different authority.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`marketing-channels`, `compliance-trade`, `events-markets`, `finance`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening cited files and tracing live callers. No fixed-seed dispatcher probe was completed (environment EIO; see prompt 29 README); no result is fabricated.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Contract state and fee bands readable; `get_market_standing` plus tool results. |
| 2. Outcome helpers | [stage-2-outcome-helpers.md](stage-2-outcome-helpers.md) | All three helpers have live callers. |
| 3. Fee bands | [stage-3-fee-bands.md](stage-3-fee-bands.md) | Calibrated bands are consumed and charged to cash. |
| 4. Roll | [stage-4-roll.md](stage-4-roll.md) | Re-prices from engine spot and pays the published fee. |
| 5. Cancel | [stage-5-cancel.md](stage-5-cancel.md) | Buyback at spot + shortfall adder; net posted to cash. |
| 6. Force majeure | [stage-6-force-majeure.md](stage-6-force-majeure.md) | Evidence gate is live; caller booleans ignored. |
| 7. Dispatcher probe | [stage-7-dispatcher-probe.md](stage-7-dispatcher-probe.md) | Probe blocked; no runtime result claimed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/payable effects; no relief reference case. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- Tools: `roll_forward_contract` (`tools/registry/advanced-systems.ts:997-1142`), `cancel_forward_contract` (`:1144-1287`), `claim_force_majeure` (`:1289-1380`), registered via `advancedSystemsToolEntries` (`:1918-1925`) and `tools/registry.ts:199-201`.
- Helpers: `contractRollOutcome` (`engine/marketing-contracts.ts:1397-1446`) called at `advanced-systems.ts:1046`; `contractCancelOutcome` (`marketing-contracts.ts:1463-1516`) at `:1186`; `forceMajeureClaimStatus` (`:1530-1555`) at `:1328` (also `marketing-contracts.ts:257`, `tools/registry/quotes.ts:667`).
- Bands: `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-45`); `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu()` (`marketing-contracts.ts:4`).
- Night relief posting: `settleDueForwardContracts` (`marketing-contracts.ts:945-1004`) posts `forceMajeureReconciliationCents` to cash for `status:'relieved'` contracts.
