# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | `sell_forage`, spot/direct sale, herd feed |
| Engine | `forageLotSaleBlockReason` (sale), `forageBaleBlockedNotice`, `isForageBaleBlockedResult`; `elevator.ts#assertLotSaleable`; but the feed path (`consumeStoredForage`) applies no equivalent block. |
| Buyer refusal | blocked unsafe bales on the sale path. |
| Ledger/NAV | blocked lot pays zero at sale. |
| Exact source symbol | `forage.ts#forageLotSaleBlockReason`; `livestock-nutrition.ts#consumeStoredForage` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Sale is refused on the unsafe truth, but the feed outlet is a weaker path that does not consume it (F-07-01).
