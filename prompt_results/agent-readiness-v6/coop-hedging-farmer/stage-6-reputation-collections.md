# Stage 6 - Reputation and collections

Verdict: **Fully functional**.

Goal: completed sales/defaults move reputation, multipliers price later settlement, collections are scheduled, appeals recorded, and `get_reputation` reads live state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Sale reputation | `recordSaleReputation` (`src/farmbench/engine/reputation.ts`) called on accepted sale settlement | source-verified |
| Default reputation | `recordDefaultReputation` (`:262`) from credit default (`credit.ts:671`) and contract default settlement (`marketing-contracts.ts:1015,1400`) | source-verified |
| Multipliers | `reputationPriceMultiplier` (`:103`), `reputationTermsMultiplier` (`:109`) applied at elevator (`elevator.ts:1316`), market sale paths (`market-sale-paths.ts:631`), options premium (`standingPriceFactor`), input supplier | source-verified |
| Collections | `settleDueCollections` (`marketing-contracts.ts`) scheduled receivables | source-verified |
| Appeal | `appeal_contract_default` for persisted-list blacklists | source-verified |
| Readout | `get_reputation` (`community.ts:423`), `regulatorStandingView` (`reputation.ts:492`) | source-verified |

## Gate Results

All applicable gates pass: reputation is earned from persisted settlement and consumed in later prices/terms - not a readout-only score.

No findings at this stage.
