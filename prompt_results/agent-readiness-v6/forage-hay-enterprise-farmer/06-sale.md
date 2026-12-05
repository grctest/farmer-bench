# Stage 6 — Sale

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon. `sell_spot` is **not** assumed to handle hay; the dedicated `sell_forage` is traced.

## Evidence matrix

| Tool / schema | Registration & availability | Handler → mutation | Engine settlement | Persisted state | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `sell_forage` (`product|productId|crop` ∈ {hay,silage}, `quantityKg|quantity`, `lotId|inventoryLotId`, `cropId|crop`) | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` order 51.9, domain `markets`, phase `M/A/E`, single entry | Validation: product must be hay/silage; positive finite quantity; lot pick = named lot or **first** matching inventory lot; `lotConsumptionBlock` (hold/traceability); `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (with covenant marker); contract-review block; `forageLotSaleBlockReason` wet-bale gate; catalog price must exist (`NOT_FOUND`) | Price: `settledLotPriceCents` with market = catalog ¢/kg × RFV factor (0.6–1.2, default rfv 100) × (1−storageLossPct≤0.95), book = lot value/unit (already RFV-revalued — single RFV application via the min, Stage 5), grade via `effectiveGradeForLot`; certification premium from `resolveCertificationSale` at **persisted** crop (below); then `sellSpotLot` re-quotes authoritatively (`spotQuoteForLot`, hay base 18 ¢/kg in `BASE_PRICES_CENTS`/market profiles) and caps at 2× quote / forces quote for `sample` | Inventory consumed once; provenance lot `quantityKg`/`depleted` synchronized in `sellSpotLot` (markets.ts lines 943–968) | `{priceCentsPerKg, revenueCents, certificationPremiumPct, ignoredArgs}` (caller price keys and mismatched caller crop echoed) | Balanced cash/crop_sales posting; certificationOutcome state carried | source-verified | Pass (F23-01 residual + F23-06, Low) |

## Trace

Caller economics are closed: the handler never reads a caller price (price args surface only in `ignoredArgs`), quantity is in kg against a kg lot, and `sellSpotLot`'s authoritative-quote cap bounds whatever the handler computed. Certification crop resolution (the historical F23-01 lead) now reads `lot.storageQuality.cropId` first (markets.ts lines 662–668), falling back to the caller value **only** when the lot carries no provenance crop — true for emergency-feed lots and any non-forage hay inventory. For provenance lots a mismatched caller `cropId` is ignored and reported; for non-provenance lots it is silently accepted (F23-01 residual).

Lot selection friction: without `lotId`, the handler sells the first `hay`/`silage` inventory row — which may be an emergency-feed lot bought at nominal 30 ¢/kg and now sold at ~18 ¢/kg×factors, a guaranteed loss the agent did not choose. Naming `lotId` is the disclosed correct path (status lists lot ids), so this is friction, not hidden state; recorded as F23-06.

Exactly-once: `sellSpotLot` consumes via `consumeInventoryQuantity` and syncs the provenance record in the same returned state; a second sale of a depleted lot fails the handler's quantity check (`INVENTORY_SHORT`) before any posting. Partial sales leave both rows consistent (`quantityKg = remaining`).

## Gate verdict: Pass

Exposed ✓ (one entry, M/A/E) Reachable ✓ Effective ✓ (catalog+RFV+grade, persisted crop for certification on provenance lots) Observable ✓ Settled ✓ Durable ✓ (provenance sync; depleted pruned at Night/bale time).
