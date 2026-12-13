# Stage 3 - Basis rejection

**Question:** is a caller-supplied basis ignored in favour of the engine quote, with a clear rejection?

**Answer:** it is ignored and echoed at `settle_elevator`, but there is no rejection code, and the engine basis itself is split across three authorities.

## What works (source-verified)

- `settle_elevator` reads `basisCentsPerBu` and `premiumCentsPerBu` only to report them: they are never used in pricing (`src/farmbench/tools/registry/logistics.ts:1589-1592`), and are listed in `ignoredArgs` when non-zero (`:2089-2094`). The same is true for `priceCentsPerBu`.
- The engine price is `destinationRealizedPriceCents(rawMarketQuote, ranked, dest, quantity)` (`:1567-1580`; `src/farmbench/engine/elevator.ts:1276-1306`), whose basis/premium come from the ranked offer, which comes from `deriveBuyerTerms` (`logistics.ts:362-391`): the catalog channel premium plus the persisted `counterpartyStanding` basis.
- `get_elevator_matrix` has no caller basis argument at all.

## What is broken or missing for an agent

### N33-04 - Basis has three authorities and the caller basis is only softly ignored

- `deriveBuyerTerms` reads raw delivery standing (`logistics.ts:368`, `:507-518`).
- `getBuyerStanding` blends that with reputation and regulator compliance (`src/farmbench/engine/buyer-standing.ts:104-155`), and `settledLotPriceCents` then applies a reputation multiplier (`src/farmbench/engine/market-sale-paths.ts:614-628`) before `settle_elevator` applies a second terms multiplier (`logistics.ts:1808-1811`).
- `engineBuyerTermsOverrides` reads `extendedSystems.marketSalePaths.buyerTermsOverrides` (`logistics.ts:343-352`), but nothing in `src/` ever writes that field (reference scan): it is dead engine state.
- The caller basis is accepted by the schema (it is in the fallback key table) and returned in `ignoredArgs`, not refused with a code. The prompt's persona expects a "clear rejection".

**Why it matters:** an agent cannot tell which basis the next quote will use, and `ignoredArgs` is a soft signal that only appears when the value is non-zero.

**Fix:** one basis authority per buyer; delete `buyerTermsOverrides` or make it the documented engine write; return a structured `IGNORED_CALLER_BASIS` (or keep `ignoredArgs` and document it as the rejection contract).

## Evidence

- Source symbols: `deriveBuyerTerms`, `getBuyerStanding`, `destinationRealizedPriceCents`, `applyReputationTermsToSettlement`, `engineBuyerTermsOverrides`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1545-1592`) -> `destinationRealizedPriceCents` (`:1575`) -> `settledLotPriceCents` (`:1754`) -> `applyReputationTermsToSettlement` (`:1808`).
- No dispatcher probe was run.
