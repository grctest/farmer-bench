# Stage 3 — Living with contracts (contract and derivatives marketer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`roll_forward_contract`, `cancel_forward_contract` and `claim_force_majeure` reprice from engine marks, keep fee overrides inside published bands, post shortfall buyback once and persist status/notices with evidence requirements.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `roll_forward_contract` / `cancel_forward_contract` (`*`) | `advanced-systems.ts:1000` / `:1147` | source-verified |
| `claim_force_majeure` (`*`) | `advanced-systems.ts:1292` | source-verified |
| Roll/cancel outcomes | `marketing-contracts.ts#contractRollOutcome:1397` / `#contractCancelOutcome:1463` | source-verified |
| Fee bands / evidence | `calibrated-finance.ts#CONTRACT_FEE_BANDS`; `marketing-contracts.ts#appealEvidenceSatisfied:168` | source-verified |

## Complete trace

- **Public tool/action & schema:** three tools registered `*` (subject to dispatcher phase rules).
- **Registration & availability:** `advanced-systems.ts#advancedSystemsToolEntries`; gated by open contract.
- **Handler:** reprices from engine mark; fee overrides clamped; relief requires recorded evidence.
- **Engine mutation:** contract status/notices updated; shortfall buyback posts once.
- **Scheduler/Night caller:** settlement helpers consume updated contract state.
- **Persisted state/invariants:** unique IDs; status persists.
- **Observation/alert:** notices disclose enabling tools.
- **Ledger/NAV settlement:** fees/shortfall post once.
- **Exact source symbols:** `marketing-contracts.ts#contractRollOutcome/#contractCancelOutcome`, `advanced-systems.ts`.

**No finding.**
