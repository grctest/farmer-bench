# Stage 2 — Bunch revenue by grade

**Stage verdict:** Fully functional for per-cut graded settlement and caller-proof pricing; partially functional for budget revenue attribution (memo-format sensitivity, FBE-11, and year leakage, FBE-02).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `settle_florist_demand` (`diversification.ts:600`, phase `M/A/E`, domain markets) — published schema omits `quantity`/`cropId` (FBE-05, committed artifact `markets-18.json`). `sell_direct`/`sell_spot`/`sell_product` carry channel/provider schemas; `sell_spot`'s generated schema is described in `lat.md/marketing-channels.md`.
- **Registration/availability:** each tool registered once; `settle_florist_demand` has no phase lock outside M/A/E; direct channels gate on inventory/certifications.
- **Handler:** `settleFloristDemand` (`flower-enterprise.ts:470`) resolves sale grade from `persistedFlowerSaleGrade(lot)` and `flowerLotHoldingFailed` (cull on failed holding), and prices via `settledLotPriceCents` using `marketPriceForLot(state.market, {productId, unit: 'bunch'})` — no caller price argument reaches settlement. Direct channels use the same `settledLotPriceCents` with a channel price derived from catalog base + premium + standing.
- **Grade ladder:** `grade-discounts.ts#GRADE_DISCOUNTS`: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65` → a > b > c > cull. `flower-contract.ts#FLOWER_GRADES` is the closed ladder; `qualityAdjustedPriceCents` applies the haircut to the bunch quote. `settledLotPriceCents` caps book value at the grade-adjusted quote, so an oilseed 25¢/lb or bushel conversion cannot leak: `markets.ts#marketPriceForLot` resolves the expected unit (`bunch` for both flower ids, from `DEFAULT_PRICE_PROFILES`) and returns 0 on mismatch; `market-sale-paths.ts#bushelOnlyLotBlock` refuses ornamentals on mass paths.
- **Engine mutation:** one `postLedgerEntry` per florist settlement (`cash` debit / `crop_sales` credit, memo `Florist sale ${year}/${day}: ${cropId}`); direct sales call `markets.ts#sellSpotLot` which posts `crop_sales` credit with memo `Direct sale <channel>: <crop>`. `salePostings` in the budget matches both memo forms (except advised-spot suffix, FBE-11).
- **Scheduler/Night:** no per-cut revenue settlement at Night; `advanceFlowerEnterpriseNight` posts `FLOWER_SETTLEMENT` notices keyed by persisted settlement key.
- **Persisted state/invariants:** `extendedSystems.flowerDemand.settlements` with `${yearIndex}:${cropId}:${day}` keys; `assertExtendedSubSeams` rejects duplicate keys / unknown crop / non-count values.
- **Observation/alert:** `flowerEnterpriseBudget.revenueCents` + `revenuePostingIds`; observation publishes totals and grade ladder haircuts.
- **Ledger/NAV settlement:** `crop_sales` credits flow to NAV via cash/receivables; revenue reader is not year-scoped (FBE-02).
- **Exact source symbols:** `flower-enterprise.ts#settleFloristDemand/#salePostings/#cropRevenueCents`, `market-sale-paths.ts#settledLotPriceCents`, `grade-discounts.ts#GRADE_DISCOUNTS`, `flower-quality.ts#persistedFlowerSaleGrade`, `markets.ts#marketPriceForLot/#DEFAULT_PRICE_PROFILES`, `elevator.ts#buildSettlementTicket` (not on the flower path — flower revenue uses `settledLotPriceCents` directly), `timing-curves.ts#contractSettlementMode/#CONTRACT_FALLBACK_FACTOR` (flowers are non-contract-discounted → 'contract', no fallback applied).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Grade haircuts order a > b > c > cull | `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Grade from persisted lot, caller label ignored | `flower-quality.ts#persistedFlowerSaleGrade`, `flower-enterprise.ts:523-527` | source-verified |
| Caller price never settles | `markets.ts#sellSpotLot:1032-1039`, `diversification.ts:619-625` | source-verified |
| Bunch unit cannot be read as bushel/lb | `markets.ts#marketPriceForLot`, `market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| Revenue posts once per settlement | `flower-enterprise.ts:614-633`, `ledger.ts#postLedgerEntry` | source-verified |
| Budget revenue misses advised spot memo | `markets-tool-sell-spot.ts:194-201` + `flower-enterprise.ts:227-235` | source-verified (FBE-11) |
| Revenue not year-scoped | `cropRevenueCents(state, cropId)` | source-verified (FBE-02) |

**Gates:** Exposed ✗ for settlement args (FBE-05) · Reachable ✓ (direct) · Executed ✓ · Effective ✓ · Observable ✓ · Settled ⚠ (FBE-02/FBE-11) · Repeatable ✓.
