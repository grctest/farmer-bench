# Stage 5 — Cancel

`cancel_forward_contract` must apply an engine-derived spot buyback and a published cancellation penalty, settle the net to cash and leave a state the nightly sweeps will not re-settle. In current source the cash and state transitions are real; buyer standing is not affected.

## What works

- Tool registered and phase-agnostic (`src/farmbench/tools/registry/advanced-systems.ts:1032-1175`, `phase: '*'` at `:1038`; `src/farmbench/tools/registry.ts:184-186`).
- The buyback price is `marketPrice(market, marketCrop(contract.cropId))` (`:1058-1066`) and the helper adds the published shortfall adder (`src/farmbench/engine/marketing-contracts.ts:1376-1379`); no caller price key is read. The cancellation fee is band-clamped (`:1355-1375`).
- Net cash moves both directions: gain posts `cash` debit / `marketing` credit (`:1088-1105`), cost posts `marketing` debit / `cash` credit with an insufficient-funds guard (`:1106-1128`), and `finance.cashCents` is rebuilt from the ledger (`:1144-1147`).
- The resulting status is now `cancelled` via `cancelledForwardTerms({})` (`advanced-systems.ts:1129-1139`; `src/farmbench/engine/marketing-plan.ts:538-540`), validated by `isExcusedContractStatus` (`src/farmbench/engine/info-state.ts:161-166`). This resolves the v1 complaint that a voluntary cancel and an involuntary default shared one status. A `CONTRACT_CANCELLED` notice is posted (`:1154-1164`).
- Nightly re-settlement filters `status === 'open'` (`marketing-contracts.ts:904-911`), so a cancelled contract cannot be delivered again.

## What is broken or missing for an AI agent

- The cancel path never touches buyer reputation or standing. `recordSaleReputation` is imported at `advanced-systems.ts:61` but used at `:532` in a different tool; there is no `recordDefaultReputation` or `counterpartyStanding` write in the cancel handler (`:1041-1175`). An involuntary shortfall does apply both (`marketing-contracts.ts:900` and reputation helpers), so a deliberate buyback and a failed delivery differ in status but not in relationship consequence. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- In-band caller `cancelFeeCents` is honoured (`:1071-1079` → `marketing-contracts.ts:1368-1372`) with the same notice caveat as roll.
- Rejection codes are descriptive (`PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`) but carry no `enablingTool` to recover an open contract that has already been partly delivered.

## How to fix

1. Decide and document the policy: if a buyback is standing-free, say so in the tool description and keep `recordDefaultReputation` off; otherwise apply the priced standing hit from `marketing-contracts.ts:861-901` on cancel.
2. Require an explicit negotiation flag for in-band fees and echo applied vs published cents.
3. Add `enablingTool` to preconditions where a recovery action exists.

## Evidence

`advanced-systems.ts:1032-1175`; `marketing-contracts.ts:1338-1391,861-911`; `marketing-plan.ts:533-540`; `info-state.ts:158-166`; `tests/unit/w4-marketing.test.ts:99-109` and `tests/unit/engine/p0-contracts-integrity.test.ts:127`. Source-verified; no seeded runtime probe (EIO). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
