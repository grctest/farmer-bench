# Stage 6 - Sale and profit (honey channels, holds, ledger/NAV, repeatability)

Can extracted honey be sold through every advertised channel under the same gates, and
can an apiary-only season be reconciled and repeated?

**Stage verdict: partially functional.** Sale plumbing is functional; season
reconciliation is blocked by HNY-01 (no apiary enterprise margin) and the
economic-viability result is **not established**.

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `sell_product` registered in `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; honey sale handler `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | pass |
| Reachable - channels | `honey_extracted` accepts `spot`, `auction`, `processor`; auction requires the nectar season; processor schedules pickup; invalid channel returns `VALIDATION_ERROR` with `allowedChannels` | source-verified | pass |
| Reachable - inventory | integer quantity > 0, `<= availableQuantity`, else `INSUFFICIENT_INVENTORY` with `availableQuantity` | source-verified | pass |
| Reachable - holds | `honeyTradeBlocked` (`registry-apiary-harvest.ts#honeyTradeBlocked`) returns `HONEY_WITHDRAWAL_ACTIVE` or `HONEY_RESIDUE_VIOLATION` with an `enablingTool`; `lotFoodSafetyBlock` enforces lot holds | source-verified | pass |
| Reachable - standing | band is the worst of persisted colony bands and `derivedApiaryBuyerStanding`; suspended blocks, otherwise caps 100/500/2000 lb (watch/reliable/preferred) and the band premium applies | source-verified | pass |
| Executed - price authority | caller price args are rejected (`INVALID_SALE`, `reason: 'product price is catalog-controlled'`); grade is the worst of lot grade and state-derived `honeyStateGrade`; caller grade labels are returned as ignored args | source-verified | pass |
| Executed - settlement | balanced posting: `cash`/`receivables` debit at revenue, `inventory` credit at book value, and the `livestock_sales` difference; pickup sales append a scheduled item | source-verified | pass |
| Effective | buyer premium and multiplier are returned (`buyerStandingPremiumPct`, `honeyBuyerPriceMultiplier`, `honeyGradeMultiplier`); residue test rows and lot lineage are reported when tested | source-verified | pass |
| Settled / durable | harvest already credits `livestock_sales` and debits `inventory` at lot value; the sale reverses inventory and trues the income to revenue, so no double count when `bookValue == lot value` | source-verified | pass |
| Repeatable | the harvest line resets on the next apiary day and multiple lots/channels can be used in one season; a second harvest/sale cycle is structurally identical | source-verified | pass |
| Economical - season reconciliation | no apiary enterprise budget or margin observation exists (HNY-01); `get_profit_levers` has no apiary lever | source-verified | **fail - HNY-01** |
| Economical - fixed-seed run | no fixed-seed apiary-only 365-day run exists or was executed | not established | not verified |

## Trace

- Public tool/action: `sell_product productId=honey_extracted channel=spot|auction|processor`.
- Registration: `src/farmbench/tools/registry/markets.ts#marketsToolEntries`;
  availability gate `LIVESTOCK_ONLY_TOOLS` in `src/farmbench/tools/registry.ts`
  requires the `livestock` domain (the honey product is a livestock-category product
  drawn from apiary colonies).
- Handler: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- Engine mutation: inventory lots, `finance.cashCents`, ledger, scheduled pickup.
- Scheduler/Night: processor pickup items are executed by the scheduled-item system;
  night settlement closes the books.
- Persisted state: lots with grade/value/hold, buyer standing, chain-audit rows.
- Observation: sale result, `get_apiary_quality`, `get_bee_treatment_guard`.
- Ledger/NAV: `inventory`, `cash`/`receivables`, `livestock_sales`.

## Economic result

- **Technical support:** honey sale works through three channels with shared holds,
  state-derived grade, buyer-band caps, and balanced postings.
- **Economic viability:** **not established.** No fixed-seed apiary-only margin exists,
  so neither profitability nor loss can be claimed for this persona. Generic reference
  profitability is not evidence for an apiary-only enterprise.
