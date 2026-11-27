# Stage 10 — Sale economics by quality grade

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-04, ALF-11, ALF-13/ALF-14).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/marketing-channels.md`, `lat.md/events-markets.md` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `GRADE_DISCOUNTS`: US No.1 0, US No.2 0.02, sample 0.15 | `engine/market-sale-paths.ts#GRADE_DISCOUNTS:22-37` | source-verified | Exposed |
| `settledLotPriceCents` pays min(booked value, grade-adjusted market quote); no caller price enters | `market-sale-paths.ts#settledLotPriceCents:108-182`; `tools/registry/markets-tool-sell-spot.ts:123-135` (`CALLER_PRICING_IGNORED`) | source-verified | Effective |
| `sell_spot` and `settle_elevator` route through the same settled pricing and `sellSpotLot` cash posting | `markets-tool-sell-spot.ts:397-497`; `engine/markets.ts#sellSpotLot:654`; `tools/registry/logistics.ts:561`, `:1201`; `tools/registry/markets-specialty.ts:1041`; `tools/registry/market-channels.ts:665` | source-verified | Settled |
| Freight/shrink/drying fee charged on eligible grain lots; buyer standing and liens enforced | `markets-tool-sell-spot.ts:342-376,440-503`; `engine/buyer-standing.ts`; `engine/lender.ts#lienSaleGuard` | source-verified | Effective |
| **`sell_forage` prices a hay/silage lot at catalog 18¢/kg × tested RFV only; lot `grade` and `storageQuality` never enter the price** | `tools/registry/markets.ts#sellForageEntry:441-535` (price `:501-512`); `catalog/data/products/feed.json:165-170` | source-verified | **Effective ✗** (ALF-04) |
| **`CONTRACT_GATED_CROPS` excludes alfalfa; `contractSettlementMode('alfalfa', false)` returns `'contract'`, so 0.8 fallback is unreachable** | `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797-802`, `#contractSettlementMode:813-819`, `#CONTRACT_FALLBACK_FACTOR:822`; `crop-completion.ts:953-955` | source-verified | **Effective ✗** (ALF-11) |
| Catalog 20,000¢/t is a reference; the payable quote comes from a 15,000¢/t market base with peak day 200 | `catalog/data/crops/alfalfa.json:45-49`; `engine/markets.ts#BASE_PRICES_CENTS.alfalfa:245-249`; `markets-tool-sell-spot.ts:141-151` | source-verified | **Settled (economic fact)** (ALF-14) |
| No alfalfa programme in `SPECIALTY_PROGRAMME_TERMS` | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-823` (only ip_corn/ip_soybean/malting_barley/etc.) | source-verified | Exposed (ALF-13) |

## Full trace

- **Public tool/action + schema.** `sell_spot` (`markets`, E, `crop`, `quantity`, `lotId`, delivery flags; price keys rejected with `CALLER_PRICING_IGNORED`), `sell_forage` (`markets`, M/A/E, `product:'hay'|'silage'`, `quantityKg`, `lotId`; caller price keys ignored), `settle_elevator`, `schedule_delivery`, `hauling`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; both sale tools provider-visible; `sell_forage` checks product/quantity/lot/lien before pricing.
- **Handler.** `sell_spot` handler (`markets-tool-sell-spot.ts:88+`); `sell_forage` handler (`markets.ts:447-534`).
- **Engine mutation.** `sellSpotLot` decrements the exact lot id, credits cash/receivables, posts `crop_sales` ledger entry; `recordBuyerSale` updates standing (`buyer-standing.ts#recordBuyerSale`).
- **Scheduler/Night caller.** `markets` tick system advances prices; collection of receivables is a Night finance path (`finance-system.ts`).
- **Persisted state and invariants.** Inventory lot quantity/value reduced once; ledger balanced via `assertLedgerBalanced`; `assertStateInvariants` each tick.
- **Observation/alert.** `SaleableLotObservation` with `gradeDiscountRate`, `netQuoteCentsPerUnit`, `spotQuoteSource`, `enablingTool:'sell_spot'` (`observe.ts:996-1022`, `observe-views.ts:352-407`); `redirect:['sell_spot','settle_elevator']` from `sell_product`.
- **Ledger/NAV settlement.** `settledLotPriceCents` grade haircut and reputation terms posted to cash; `sell_forage` posts `Forage sale: ${product}` via `sellSpotLot` at RFV-derived price.
- **Source symbols.** `market-sale-paths.ts#GRADE_DISCOUNTS:22`, `#settledLotPriceCents:108`; `markets-tool-sell-spot.ts:123`, `:397`, `:488`; `tools/registry/markets.ts#sellForageEntry:441`; `engine/markets.ts#BASE_PRICES_CENTS.alfalfa:245`, `#sellSpotLot:654`; `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797`.

## Defects

ALF-04 (High), ALF-11 (Medium), ALF-13 (Low), ALF-14 (Low). The `harvest_field` graded lot is priced honestly by `sell_spot`; the forage hay outlet and the unsold-lot fallback are not.
