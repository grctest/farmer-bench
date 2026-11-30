# Stage 3 — Living with contracts

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `advanced-systems.ts#roll_forward_contract/#cancel_forward_contract/#claim_force_majeure` | one entry each | source-verified |
| Reachable | `contractId` admitted; phase rules | source-verified |
| Executed | `marketing-contracts.ts#contractRollOutcome:1397/#contractCancelOutcome:1463` | live | source-verified |
| Effective | `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` bounds; shortfall buyback once | source-verified |
| Observable | status/notices persisted | source-verified |
| Settled | fee/shortfall ledger once | source-verified |
| Repeatable | second roll/cancel guarded | source-verified |

## Complete trace

Rollover and cancellation reprice from the engine mark, keep fee overrides inside published bands, post shortfall buyback once, and persist status/notices. `claim_force_majeure` requires recorded evidence via `appealEvidenceSatisfied`. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
