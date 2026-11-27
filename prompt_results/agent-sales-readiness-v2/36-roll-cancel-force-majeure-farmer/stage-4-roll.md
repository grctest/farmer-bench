# Stage 4 — Roll

**Status: works; fee leaves cash and the contract is re-priced from engine state.**

`roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:997-1142`) requires an open contract (`:1016-1022`), a positive engine spot price (`marketPrice(market, marketCrop(contract.cropId))` at `:1023-1031`) and remaining undelivered quantity (`:1032-1042`). It calls `contractRollOutcome` (`:1046-1051`) with engine old/new prices and only an optional in-band caller fee.

When `outcome.feeCents > 0`, it checks cash, posts a `marketing` debit / `cash` credit (`:1061-1087`) and recomputes `finance.cashCents`. It validates the new `deliveryDay` (`:1088-1099`), then writes `priceCentsPerUnit = spotPriceCents`, new `deliveryDay`/`deliveryYearIndex` and `htaPriced:true` for HTA contracts (`:1104-1109`). The result echoes the full outcome, `newPriceCentsPerUnit`, the new delivery date and a min-price structured payoff (`:1124-1138`). No caller-supplied new price is accepted.

**No finding.** Live-caller chain: `roll_forward_contract` (`:1000`) → `contractRollOutcome` (`marketing-contracts.ts:1397`) → `postLedgerEntry` (`:1069`) → contract update (`:1116-1121`). Source-verified, not runtime-probed.
