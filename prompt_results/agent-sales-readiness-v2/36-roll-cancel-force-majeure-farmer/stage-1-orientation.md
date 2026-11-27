# Stage 1 — Orientation

**Status: partial.**

Contract state is readable through the tool results of `sign_marketing_contract` (`tools/registry/markets.ts:361,454`), `price_hta` (`:495,503`), `get_market_standing` (`tools/registry/market-channels.ts:311-330`) and the persisted `market.contracts` records (`src/farmbench/engine/marketing-contracts.ts:639-674,1336-1363`). `buildObservation` (`engine/observe.ts:2280`) does not publish a forward-contract slice with fee bands or claim-evidence requirements; it shows futures/options positions (`engine/observe-views.ts:684-699`).

The published fee bands are in `CONTRACT_FEE_BANDS` (`engine/calibrated-finance.ts:37-45`: htaLock 2–4c, htaRoll 3–5c, shortfall cancellation 10–15c, basisLock 0–2c, min-price premium 15–30c, service 4c, deferred storage 5c/month). The evidence requirement is only in the `claim_force_majeure` tool description (`advanced-systems.ts:1296-1297`).

**Finding (low, source-verified):** an agent needs to read source/docs to learn the fee bands and evidence gates; they are not in the observation surface. Fix: add a `contractActions` slice with per-contract `status`, `rollFeeCentsPerBu`, `cancelFeeBandCents`, `claimEvidenceRequired:['filed','inspectorSignoff'|'weatherRecord']` and `enablingTool` for each action.

Live-caller chain: `get_market_standing` (`market-channels.ts:311`) → `market.contracts` (written at `marketing-contracts.ts:639,1336`). Source-verified, not runtime-probed.
