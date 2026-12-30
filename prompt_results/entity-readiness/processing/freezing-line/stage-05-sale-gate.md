# Stage 5 — Sale gate and price authority

Gate result: **Partial** — the register price and finished-good gate are engine-owned and
every processed-good outlet reaches them, but the two primary outlets do not price a downgraded
finished grade identically (FRZ-02), `sell_product` has no lot selector (FRZ-04), and the
recovery tool on a blocked sale is wrong (FRZ-08).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Price authority | `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:211`): only `processed_<kind>` where `isProcessingLineId(kind)`; returns `PROCESSING_LINES[kind].salePriceCentsPerKg` = 1,500 for freezing | source-verified |
| Sale gate | `finishedGoodSaleGate` (`value-added-processing.ts:667`): `EXPIRED_PRODUCT` if batch spoiled or `now >= produced + effectiveShelfLifeDays`; `TRACEABILITY_INCOMPLETE` if no `sourceLotId` or `!traceabilityComplete(lot)`; `WITHDRAWAL_ACTIVE` if inherited or herd withdrawal | source-verified |
| Traceability of minted lot | `processValueAddedBatch` sets `processedFromLotId: source.id`, so `traceabilityComplete` passes | source-verified |
| `sell_direct` accepts `processed_*` | `src/farmbench/tools/registry/market-channels.ts:499`; `finishedPrice` branch, any `direct` channel allows it even when `crop_ids` does not list it | source-verified |
| `sell_direct` price | base = register 1,500; `directSalePriceCents(base, premiumPct, standing)`; `settledLotPriceCents` with `bookValueIsCostBasisOnly` (cropId `processed_*`) → `qualityAdjustedPriceCents(channelPrice, grade)`; caller price keys echoed in `ignoredArgs` | source-verified |
| `sell_direct` gate call | `finishedGoodSaleGate(state, lot, state.clock)` at `market-channels.ts:916` and again via `settledLotPriceCents`/`lotSettlementGuard` | source-verified |
| `sell_product` accepts `processed_*` | `src/farmbench/tools/registry/markets.ts:1372` → `sellFinishedGoodLot` (`markets.ts:170`) | source-verified |
| `sell_product` price | `priceCentsPerKg = finishedGoodPriceCentsPerKg(product)` (1,500); non-flower grade ignored; `sellSpotLot(..., priceIsStateDerived: true, authoritativePriceCentsPerUnit: 1,500)` | source-verified |
| `sell_product` gate call | `finishedGoodSaleGate` filtered for saleable lots and re-checked at `markets.ts:255`; lien via `lienSaleGuard`; `lotSettlementGuard` | source-verified |
| `sell_product` availability without livestock | `availableToolsForState` exposes `sell_product` when processed inventory/lines/batches exist (`registry.ts:1098-1131`) | source-verified |
| Other outlets gate | `settle_specialty_contract` (`markets-specialty.ts:1007`), neighbour/donation (`community.ts:432`), limit orders (`market-system.ts:1793`) all call `finishedGoodSaleGate`; `sell_spot`/`settle_elevator` reject non-bushel kg lots before pricing | source-verified |
| Caller price at `sell_direct` | `FINISHED_GOOD_PRICE_ARGS` + `IGNORED_SALE_PRICE_ARGS` + `grade` echoed as `ignoredArgs` | source-verified |
| `sell_product` grade parity | non-flower finished goods are grade-blind → **FRZ-02** | source-verified |
| Lot selection | `sell_product` picks `saleableLots.find(qty >= requested) ?? saleableLots[0] ?? lots[0]` — no `lotId` arg → **FRZ-04** | source-verified |

## Trace

- **Public tool/actions**: `sell_direct { channel, crop, quantity, lotId? }`,
  `sell_product { product, quantity }`.
- **Registration**: `market-channels.ts:499` (`sell_direct`), `markets.ts:1372`
  (`sell_product`); one entry each.
- **Availability predicate**: `sell_direct` phase `M/A/E` always; `sell_product` phase `M/A/E`
  and admitted for non-livestock farms when `hasValueAddedInventory` (processed lot, line or
  batch present).
- **Handler**: `sell_direct` finished branch; `sellFinishedGoodLot` for `sell_product`.
- **Engine mutation**: `sellSpotLot` consumes the lot, posts debit `cash` / credit `crop_sales`,
  updates `finance.cashCents`, records buyer standing (`recordBuyerSale`); `sell_direct` also
  charges direct labour and updates the channel day counter.
- **Scheduler/Night caller**: none (synchronous).
- **Persisted state/invariants**: no batch mutation on sale; the Night pass later prunes
  batches whose output lot is gone (`activeProcessingBatches`).
- **Observation/alert**: `valueAddedObservation.finishedLots` publishes the register price and
  estimated revenue; expiry alerts enable `sell_direct`.
- **Ledger/NAV**: cash + `quantity × settled price`; `crop_sales` credit; inventory reduced by
  the sold quantity. A finished lot's book value is a cost basis and does not cap the payable.

## Price arithmetic (source-derived)

- `sell_product`, conforming `frozen` lot: **1,500¢/kg**.
- `sell_direct` via `direct_local` (no premium): `1,500 × (1 + 0)` = **1,500¢/kg**.
- `sell_direct` via `direct_csa` (22 % headline, standing 100): **1,830¢/kg**, less the direct
  labour charge (1.5 min/unit × 1,800¢/h / 60 = 45¢/kg at 100 % standing).
- A downgraded finished lot (source grade e.g. `chilled`, `US No. 2`) is haircut at
  `sell_direct` (0.75 / 0.98) but paid the full 1,500¢/kg at `sell_product` (FRZ-02).

## Defects

- **FRZ-02** — finished-good grade is applied only on the direct channel; `sell_product`
  ignores it for non-flower goods.
- **FRZ-04** — `sell_product` cannot target a specific lot and does not split across lots.
- **FRZ-08** — a blocked `EXPIRED_PRODUCT` sale points the agent at `get_food_safety_status`
  (`sell_direct`) or `process_value_added_batch` (`settle_specialty_contract`), not
  `dispose_expired_finished_good`.
- **FRZ-10** — `settle_specialty_contract` gates a processed lot then fails with
  `INVALID_SALE` because `marketPrice(market, 'processed_*')` is 0.
- **FRZ-11** — see stage 4 (no holding-structure assignment for processed kg lots).
