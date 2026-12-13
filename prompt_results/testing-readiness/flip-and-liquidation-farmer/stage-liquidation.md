# Stage: liquidation haircut

Design intent: `lat.md/scoring.md#NAV and outcomes` says bankruptcy forces the liquidation basis and `FORCED_LIQUIDATION_HAIRCUTS` is the sole growing-crop haircut authority. The prompt asks that terminal liquidation applies the documented haircut once.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_nav_breakdown` reports holding and forced bases (`src/farmbench/tools/registry/observability.ts:1455-1500`). |
| Reachable | Yes | any terminal score. |
| Executed | Yes | `scoreFarmRun` computes both bases and selects (`src/farmbench/engine/scoring.ts:1320-1360`). |
| Effective | Yes | a bankrupt terminal state always resolves to `'bankrupt'`, overriding a caller `'completed'` (`:1326-1329`). |
| Observable/recoverable | Yes | `FarmScoreBreakdown` carries both bases. |
| Settled/durable | Yes | `terminalSettlementPayout` runs only on the forced basis (`src/farmbench/season/attempt.ts:155-186`). |
| Repeatable/economical | Yes | pure function of state. |

## Per-stage trace

- **Basis selection:** `terminalBasis = resolvedOutcome === 'completed' ? terminalHolding : terminalForced` (`scoring.ts:1350-1351`).
- **Haircut table:** inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85, apiary 0.85, growing `PROVISIONAL_GROWING_CROP_HAIRCUT`, perennial 0.85, automation 0.6, sensors 0.5, waterRights 0.7, ecosystem credits 0.5, environmental quality 0, certification 0; receivables/prepaid/coop/margin/landEnterprise/leaseRent 1 (`:1084-1110`).
- **Once:** `collectRawSums` gathers par values and `assembleNav` applies each bucket's factor once (`:780-830`, `:920-1030`).
- **Settlement:** the forced payout goes through `terminalSettlementPayout` and `insolvencyRecovery` (`scoring.ts:1731-1780`; `src/farmbench/season/attempt.ts:155-186`).
- **Ledger/NAV:** the terminal posting is `cash` debit / `capital_gains` credit, balanced (`attempt.ts:170-181`).
- **Source symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#FORCED_LIQUIDATION_HAIRCUTS`, `#terminalSettlementPayout`.
- **Evidence class:** source-verified.

## Notes

The haircut is applied once per bucket and the terminal basis cannot be bypassed by a caller outcome label. No finding in this stage.
