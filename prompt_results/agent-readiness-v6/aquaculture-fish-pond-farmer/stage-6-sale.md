# Stage 6 — Sale

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState`; horizon 365 days / 1,460 ticks. **No runtime probe.**

## Public tool and exact schema

`sell_fish` — order 152, domain `markets`, phase `M/A/E`, provider-visible, exported, no prerequisite.
Generated provider schema properties: `quantityLb` (`number`), `lot_id`/`lotId` (generic keyword match only), `channel`, `buyer`, `buyerId`, `premiumChannel`, unrelated generic keys; no `required` clause. The handler reads only `quantityLb` — **`lotId` is never read** (F14-04).

## End-to-end trace (evidence matrix)

| Step | Source symbol | Behaviour / persisted result | Evidence |
|---|---|---|---|
| Handler | `crop-animal-expansion.ts` entry 152 | runs `fishLienSaleGuard(applications, state.inventory)`; if blocked returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'`; else `sellFish(state, quantityLb, clock)`; failures return `data: {}` (engine `enablingTool` dropped) | source-verified |
| Lien guard | `lender.ts#fishLienSaleGuard` | filters to `productId === 'fish'` and checks `lienSaleGuard(applications, lot.id)` for each; a pledged fish lot blocks the sale | source-verified |
| Quantity gate | `animal-enterprises.ts#sellFish` (L1642) | negative/zero/non-safe-int → `INVALID_QUANTITY`; total available fish lb → `INSUFFICIENT_INVENTORY` | source-verified |
| Dead-lot gate | `sellFish` | any fish lot with `quantity <= 0` or `grade 'dead'` → `DEAD_FISH_NOT_SALEABLE` (`enablingTool: 'harvest_fish_pond'`, dropped at the tool) | source-verified |
| Lot selection | `sellFish` | **iterates `state.inventory` in array order (FIFO across all fish lots)**; the requested `lotId` is ignored | source-verified |
| Safety gate | `animal-enterprises.ts#fishLotConsumptionBlock` (L1607) → `food-safety.ts#lotConsumptionBlock` | shared consumption block (`requireTraceability: false`); a block returns its code (`enablingTool` dropped at the tool) | source-verified |
| Pricing | `sellFish` + `market-sale-paths.ts#settledLotPriceCents` | `perLb = lot.valueCents / lot.quantity`; `lotGrade = lot.grade` (persisted at harvest); quote = `fishProvisionalPrice().centsPerLb × FISH_GRADE_MULTIPLIER[grade]`; `settledPerLb = min(perLb, quote)`; `revenue += round(settledPerLb × take)`; no caller price is accepted | source-verified |
| Partial lot | `sellFish` | `take = min(remaining, lot.quantity)`; full sale splices the lot, partial decrements `quantity` and `valueCents` by the proportional reserve | source-verified |
| Posting | `sellFish` + `ledger.ts#postLedgerEntry` | single balanced posting `cash` debit / `livestock_sales` credit for total revenue; `finance.cashCents` re-derived from the ledger | source-verified |
| Price authority | `animal-enterprises.ts#fishProvisionalPrice` (L107), `catalog/provisional.ts#PROVISIONAL_REGISTER` | resolves `fish-cents-per-lb` = 500 from the provisional register; `FISH_CENTS_PER_LB = catalogFishCentsPerLb() ?? 500`; `source: 'catalog'` in a normal run; the literal is only the fallback | source-verified |
| Product redirect | `registry/markets.ts` (`sell_product`) → `registry/market-sale-redirect.ts#cropSaleRedirectFor` | a fish lot is not a catalog product and has a harvest lot → `hasHarvestLot` → `VALIDATION_ERROR` with `redirect: ['sell_spot']` (no channel accepts `fish`). `sell_spot` then fails with no current fish quote. The redirect never names `sell_fish` (F14-13) | source-verified |
| Observation / NAV | `observe-views.ts` (ponds slice); `scoring.ts#collectRawSums` | pond status remains; sold lots leave inventory; proceeds become cash; NAV moves from inventory value (haircut 0.85 in forced basis) to cash | source-verified |

## Confirmed open finding F14-04 (Medium)

`sell_fish` accepts `lot_id`/`lotId` in the provider schema and validation but ignores it: FIFO across all fish lots. A caller requesting a specific lot (e.g. a higher-grade lot) receives cash for whichever fish lot is first in `inventory`. The engine `sellFish` signature has no `lotId` parameter. No other outlet supports fish, so the lot identity is simply not addressable.

## Secondary finding F14-14 (Low)

Stocking debits the ledger `livestock` asset account; the harvest mints the inventory lot without any ledger posting, and the sale credits `livestock_sales` only. The `livestock` asset balance from stocking is never cleared, so the ledger-derived balance sheet carries a permanent standing fish asset after the fish are sold. NAV uses state (inventory/cash), so the score is unaffected; reporting is inconsistent.

## Gate verdicts

- **Exposed / Reachable / Executed:** yes.
- **Effective:** pricing and grade are state-derived and consistent; the lot-identity promise is not honoured.
- **Observable / recoverable:** partial (lien/dead/safety codes specific but `enablingTool` dropped at the tool layer).
- **Settled / durable:** cash posts once and reconciles with the ledger; proceeds survive into NAV.
