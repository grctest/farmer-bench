# Stage 5 - Property tax and gains

Persona tracks property tax and capital-gain treatment. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Property tax | `src/farmbench/engine/property-tax.ts#applyPropertyTax` (`23-163`), Night caller `finance/obligations-night.ts#propertyTaxNight` (`559-602`) | accrues day 1, installments day >= 31 and >= 214 |
| Land liability | `tax.ts#propertyTaxLiabilityCents` (`695-706`) | owned acres x assessment |
| Land sale gain | `tax.ts#landSaleGainCents` (`945-956`), `#postLandSaleGain` (`1059-1175`), `#applyPendingLandSaleGains` (`1359-1406`) | Night + filing |
| Asset disposal gain | `#applyPendingAssetSaleGains` (`1310-1356`), `#postAssetDisposalGain` (`1181-1298`) | machines and structures |
| Holding period | `#LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS` = 365 (`890`), `#heldLongEnoughForCapitalGain` (`994-1005`) | ticks-based |
| Capital gains account | `CAPITAL_GAINS_ACCOUNT_ID` (`873`), `#untaxedCapitalGainsCents` (`918-942`) | cumulative |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Property tax accrual | once per year on day 1, marked by year index | pass | `property-tax.ts:37-75` | source-verified |
| Property tax payment | two installments, once each | pass | `77-155` | source-verified |
| Property tax shortfall | disclosed and handed to the failure candidate, but the installment still posts (cash can go negative) | partial | `119-148`; `obligations-night.ts:589-600` | source-verified |
| Land sale gain | re-derived from the persisted sale posting; caller gain never authority | pass | `1082-1113` | source-verified |
| Asset sale gain | machine/structure disposal classified from memos and basis | pass | `1310-1356` | source-verified |
| Parity | machine/structure and land disposal share one gain rule | pass (both use the holding-period gate and the capital-gains account) | `1107-1113,1236-1242` | source-verified |
| Basis | basis persists after disposal | **fail** - re-stamped on sale (part of TAX-05) | `1271-1281` | source-verified |
| Once-only | markers prevent re-posting the same sale | pass | `1079-1081,1201-1203,1320-1321` | source-verified |
| Observable | notices for gain recorded and property tax due/accrued | pass | `1163-1174,1283-1297`; `obligations-night.ts:567-588` | source-verified |

## Trace

1. **Property tax.** On day 1 of each year the owned-acre liability is posted `taxes`/`taxes_payable` and the installment counter resets. From day 31 and day 214 the two installments post `taxes_payable`/`cash`; a shortfall is reported (and may draw an operating line elsewhere) while the installment still posts.
2. **Land sale.** `sell_land` posts a `Sell land ` memo with land credit and other-income gain. `applyPendingLandSaleGains` finds unprocessed postings, derives basis from the posting (or a persisted basis key), and calls `postLandSaleGain`, which re-check the holding period and reclassifies at most the recorded gain into `capital_gains`.
3. **Asset sale.** `applyPendingAssetSaleGains` scans `Equipment sale `/`Structure sale ` memos, derives proceeds from cash or asset legs, reads the persisted basis, and posts the capital-gain reclassification with the same holding-period gate.
4. **Filing.** `untaxedCapitalGainsCents` adds unassessed gains to income and the return marks them assessed.
5. Both paths are once-keyed by posting id/asset id.

## Notes

- Losses floor at zero (`landSaleGainCents` returns `max(0, ...)`), so a capital loss gives no offset.
- Opening/inherited assets without a purchase memo are presumed long-held (`heldLongEnoughForCapitalGain:999-1000`), so their gain is always long-term.
