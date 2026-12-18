# Stage 6 — Sale

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified` unless marked `committed-artifact`. Runtime behavior was **not re-probed**.

**Stage verdict: Partially functional.** `sell_forage` is a single registered tool that settles a kg quantity at the catalog price adjusted by persisted RFV and certification, ignores caller prices, enforces hold/lien/contract/wet-bale gates, consumes inventory and posts cash through `sellSpotLot`. F23-01 (caller `cropId` overriding provenance) is **fixed**. The stage is reduced by the advertised `product`/`quantity` arguments being absent from the provider schema, by first-lot selection when `lotId` is omitted, and by the wet-bale gate living only in this tool rather than the shared settlement path.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **Fail** | generated `inputSchema` for `sell_forage` omits `product`, `productId`, `crop`, `lotId`, `quantity`, `quantityKg` and instead advertises `priceCentsPerBu` it never reads (`registry.ts#mutationToolArgKeys:391-413`) |
| Reachable | Pass | one registration, order 51.9, `markets`, `M/A/E`; no domain/opening prerequisite; gates are inside the handler |
| Executed | Pass (static) | `markets.ts:706-906` → gates → `sellSpotLot` (`engine/markets.ts:932-1138`) |
| Effective | Pass (static) | catalog price × RFV × spoilage × grade × certification; inventory consumed; cash posted; forage lot depletion synced |
| Observable / recoverable | Pass | specific codes (`INVENTORY_SHORT`, `SALE_REQUIRES_LIEN_RELEASE`, `WET_BALING_COMBUSTION_RISK`, hold/contract codes) with `enablingTool` where relevant |
| Settled / durable | Pass (static) | `sellSpotLot` posts `cash`/`crop_sales` once, consumes quantity, syncs forage lot quantity/depleted |
| Repeatable / economical | Pass | second lot sale works with explicit `lotId`; caller prices echoed as ignored; no duplicate cash |

## Evidence matrix

| Tool/action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| `sell_forage product=hay quantityKg=<n> lotId=<id>` | single entry, order 51.9, `markets`, `M/A/E`; schema lacks product/quantity/lotId | product ∈ {hay,silage}; finite positive qty; live lot with sufficient quantity; hold/lien/contract/wet gates pass | `markets.ts#marketsToolEntries` sell_forage invoke `706-906` | `sellSpotLot` consumes inventory, posts cash, syncs forage lot | none (synchronous) | inventory row removed/pro-rated; `forage.lots[].quantityKg`/`depleted` updated (`engine/markets.ts:1103-1128`); one-to-one invariant | `ignoredArgs` echoes caller price/crop keys; specific refusal codes | `cash`/`crop_sales` ledger once | `src/farmbench/tools/registry/markets.ts#sell_forage`, `src/farmbench/engine/markets.ts#sellSpotLot` | `source-verified` |
| Lien gate | n/a | pledge + no release/payoff → refuse | `lienSaleGuard(applications, lot.id)` (`markets.ts:764-774`) | none on refusal | n/a | `programsState.applications` markers | `SALE_REQUIRES_LIEN_RELEASE` + `pay_off_lien`/`release_lien` | n/a | `src/farmbench/engine/lender.ts#lienSaleGuard:844-871`, `#lienSaleDecision:856-871` | `source-verified` |
| RFV adjustment | n/a | `lot.testedRfv ?? 100`, factor clamp [0.6,1.2] | `markets.ts:802-824` | price scaled | n/a | RFV stamped by Night (stage 5) | `priceCentsPerKg`, `quantityKg` in result | cash from settled price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:476-590` | `source-verified` |

## Complete trace

The handler accepts `product|productId|crop` but only `hay`/`silage` pass (`markets.ts:708-715`); `quantityKg` (fallback `quantity`) must be finite and positive (`716-731`); `lotId|inventoryLotId` selects the lot, and when absent `.find(product && quantity>0)` picks the **first** matching lot (`732-748`) — with several hay lots this liquidates an arbitrary one (F23-07). Gates, in order: `lotConsumptionBlock` (hold/quarantine/traceability/residue, with its `enablingTool`), `lienSaleGuard`, `contractReviewBlock`, and `forageLotSaleBlockReason` (wet bale / combustion risk) (`749-795`).

**Caller-price rejection and F23-01 (fixed):** price comes from `context.catalog.products` `base_price.amount_cents` (hay 18 c/kg, silage 6 c/kg — `committed-artifact` from `catalog/data/products/feed.json:165-195`), scaled by `clamp(rfv/100,0.6,1.2)` and `(1 − storageLossPct)` and passed to `settledLotPriceCents`, whose own grade/refusal logic overrides a caller grade label. Caller price-like keys are never read for pricing and are echoed in `ignoredArgs` (`markets.ts:896-903`). Provenance now wins over caller crop: `provenanceCrop = lot.storageQuality?.cropId` is preferred; a conflicting caller `cropId`/`crop` is echoed as ignored (`markets.ts:841-853`). Bale-minted lots always persist `storageQuality.cropId = windrow.cropId` (`forage.ts:1218-1219`), so the fix covers the normal forage path.

Certification premiums apply on this outlet through `resolveCertificationSale` with the source-derived `cropId` (`markets.ts:854-868`), matching `lat.md/compliance-trade.md:133`.

**Settlement:** `sellSpotLot(..., priceIsStateDerived = true)` (`markets.ts:869-884`) honors the catalog-derived price rather than substituting a second quote. It caps by available/reserved quantity, calls `consumeInventoryQuantity`, posts a balanced `cash`/`crop_sales` entry, and explicitly syncs `extendedSystems.forage.lots[].quantityKg`/`depleted` from the remaining inventory row (`engine/markets.ts:1053-1128`). Storage occupancy is derived from inventory lots, so removing a lot frees capacity implicitly. Forage quantity is not separately decremented twice.

**Wet-bale gate is tool-local:** `forageLotSaleBlockReason` has exactly one caller, this handler (`markets.ts:788`); `sellSpotLot` itself has no wet-bale check (`engine/markets.ts:991-999` checks only graded/unsafe via `gradedLotSettlementBlock`). Other `sellSpotLot`-backed outlets would not refuse a wet hay lot, though today hay/silage have no crop/market quote so `sell_spot` returns `INVALID_SALE` before settlement (`markets-tool-sell-spot.ts:271-285`) — defense-in-depth gap, Low (F23-08).

`lienSaleGuard` checks `collateral_pledge:<lotId>`, `lien_release:<lotId>` and `lender_payoff:<lotId>` markers in `programsState.applications` and returns `SALE_REQUIRES_LIEN_RELEASE` with the correct enabling tool (`lender.ts:844-871, 893-957`). `warehouseReceiptKey`/`recordWarehouseReceipt` (`lender.ts:164-198`) write a separate receipt marker that the guard does not consult — informational, not a bypass.

## Regression scenarios

- **Positive:** bale a lot, test it so `testedRfv = 110`, sell 1,000 kg with no caller price → catalog price scaled by 1.10, `cash` debited once, inventory quantity reduced, provenance lot quantity synced, no `cropId` in `ignoredArgs` when it matches provenance.
- **Negative:** caller supplies `priceCentsPerKg: 1` and a conflicting `cropId` → price unchanged and both keys echoed in `ignoredArgs`; pledged lot → `SALE_REQUIRES_LIEN_RELEASE`; wet lot → `WET_BALING_COMBUSTION_RISK`; two lots with no `lotId` → after the fix `AMBIGUOUS_LOT` listing both ids, with one lot still settling normally.
