# Stage 1 — Orientation

Design intent: `marketing-channels#Forward contracts and collections` requires contract state, fee bands and evidence requirements to be visible before an action.

**Status: partial; partially resolved via read tools. (source-verified)**

Contract state is readable through `sign_marketing_contract` (`tools/registry/markets.ts:454`), `price_hta` (`:503`), `get_market_standing` (`market-channels.ts:311`) and persisted `market.contracts` (`engine/marketing-contracts.ts:639-674,1336-1363`). Fee bands and enabling tools are exposed by `get_contract_terms` (`tools/registry/quotes.ts:642-686`), which returns `feeBands: contractFeeBandMenu()` per open contract plus `enablingTool:'roll_forward_contract'` / `'cancel_forward_contract'` and a `claim` status. `buildObservation` itself has no contract-action slice (only futures/options positions).

**Finding (low, source-verified; partially resolved):** no explicit `claimEvidenceRequired` names or per-contract action slice in observation; the agent must call `get_contract_terms`. Fix: add a small `contractActions` observation slice with `status`, `rollFeeCentsPerBu`, `cancelFeeBandCents`, `claimEvidenceRequired` and enabling tools, citing `get_contract_terms`.

Live chain: `get_contract_terms` (`quotes.ts:642`) → `contractFeeBandMenu()` (`marketing-contracts.ts:51`) → `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37`).
