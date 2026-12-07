# Option position — Stages 4–6: Nightly life/deadlines, cross-instrument gates, reputation

Overall for this group: **Partially functional**. Nightly marks, expiry settlement and short-option margin calls run; cross-instrument gates are mostly not applicable; standing prices premium but carries no default memory.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 Nightly life/deadlines | `get_options`; `close_position` for voluntary close | `advanced-systems.ts:186`; `markets.ts:1193` | `optionNightMark`, `optionMarginCallCents`, `settleOptionPosition` | expiry auto-settles at engine close (`financial-lifecycle.ts:77-92`); short margin call posts shortfall (`financial-lifecycle.ts:156-180`, `market-system.ts:1897`) | `advanceFinancialLifecycles` + market system | `markValueCents`, `markPriceCents`, `markDay`, `expiresDay` persisted (`options.ts:348-368`) | mark source `live`/`persisted_nightly` (`advanced-systems.ts:224-227`) | settlement + margin release balanced (`financial-lifecycle.ts:93-130`) | `options.ts:447-456`, `financial-lifecycle.ts:77-180` | source-verified |
| 5 Cross-instrument gates | n/a / `lienSaleGuard` for collateralized sales | options are not inventory collateral | n/a | options do not participate in lien or insurance covenants | n/a | no pledge marker for option positions | n/a | n/a | `lender.ts:815` | source-verified (not applicable) |
| 6 Reputation/standing | `get_options` shows no standing | derived from persisted score at open | `standingPriceFactor` | premium widened ±10% by processor standing (`options.ts:118-129`) | n/a | no `recordDefaultReputation` call in settlement path | standing not echoed in `get_options` | no NAV value | `options.ts:123-129`, `advanced-systems.ts:749` | source-verified |

## Trace
- **Nightly life:** `advanceFinancialLifecycles` settles expired positions at `marketPrice(...) || strike` and posts cash + margin release; `market-system.ts` persists nightly marks and raises maintenance calls on short positions using `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` (`options.ts:337-342`).
- **Cross-instrument:** the instrument has no inventory or lien surface, so lien/insurance gates do not apply; the relevant gates are cash at open and margin at Night.
- **Standing:** only the open premium uses reputation; a defaulting counterparty is not remembered by the option loop (OP-F5).
- **Not verified:** whether `close_position` accepts option ids in current source (the registry entry exists at `markets.ts:1193` but was not traced).
