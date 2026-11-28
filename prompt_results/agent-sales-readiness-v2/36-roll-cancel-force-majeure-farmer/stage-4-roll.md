# Stage 4 — Roll

Design intent: a priced roll must change contract state and pay the published fee.

**Status: works. (source-verified)**

`roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:1000-1142`) requires an open contract (`:1016-1022`), a positive engine spot (`marketPrice(market, marketCrop(contract.cropId))`, `:1023-1031`) and remaining undelivered quantity (`:1032-1042`). It calls `contractRollOutcome` (`:1046-1051`) with engine old/new prices and only an optional in-band caller fee. When `outcome.feeCents > 0` it checks cash, posts a `marketing` debit / `cash` credit (`:1061-1087`) and recomputes `finance.cashCents`; it validates the new delivery day (`:1088-1099`) then writes `priceCentsPerUnit = spotPriceCents`, new dates and `htaPriced:true` for HTA (`:1104-1109`). The result echoes the full outcome and new price/date (`:1124-1138`). No caller-supplied new price is accepted.

**No finding.** Out-of-band caller fees are only reported (`ignoredFeeOverride`), see stage 5 and findings F-05.

Live chain: `roll_forward_contract` (`:1000`) → `contractRollOutcome` (`marketing-contracts.ts:1397`) → `postLedgerEntry` (`:1069`) → contract update (`:1116-1121`).
