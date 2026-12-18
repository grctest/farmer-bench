# Gate 08 — Valued and refused correctly

Verdict: **Partial** (quality→grade→book value→cash is one truth at the canonical outlet; refused grades and relabel attempts are rejected; but sale-only lien guard, positive-NAV refused lots, wrong sale redirect and no cold chain leave weak-outlet/valuation gaps).

Evidence: source-verified (no probe).

## Trace tuple

| Field | Value |
|---|---|
| Public tools | `sell_perennial_fruit` (registry 150.55), `donate` (community.ts), `trade_with_neighbour`, `sell_product` (redirect), `disposePerennialFruitLot` via donation refused branch. |
| Schema | `lotId`/`lot_id`; no caller-supplied price, grade, basis or lien release is accepted. |
| Handler | `sellPerennialFruitLot` (1125-1248); `cropSaleRedirectFor` (market-sale-redirect.ts:22-56); donation paths. |
| Engine mutation | Lot consumption + cash posting at sale; lot removal + loss posting at disposal. |
| Scheduler / Night caller | None (sale/disposal agent-called); Night quality pass skips fruit lots (no `storageQuality`). |
| Persisted state | `lot.grade`, `lot.valueCents`, `lot.fruitSaleBasis`, `lot.provisional*`, `programsState.applications` liens, inventory. |
| Observation / alert | Sale result data carries `grade`, `saleBasis`, `holdingWindow:'none'`, `priceCentsPerUnit`, `revenueCents`; rejection codes name the gate. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES`, `isFruitInstantSaleBasis`, `lienSaleGuard`, `bushelOnlyLotBlock`; disposal `FRUIT_DISPOSAL_COST_CENTS`. |
| Ledger / NAV | `cash`/`crop_sales` at sale; `losses`/cash at disposal; NAV inventory sum includes lot value. |
| Exact symbols | `#sellPerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#FRUIT_QUALITY_REFUSAL_CODE`, `#FRUIT_INSTANT_SALE_BASIS`, `#FRUIT_INSTANT_SALE_ONLY_CODE`, `#isFruitInstantSaleBasis`, `#disposePerennialFruitLot`. |
| Evidence class | source-verified. |

## Valuation chain

`perennialBlockFactor` → grade (≥0.85 US No. 1 ×1.0; ≥0.7 US No. 2 ×0.85; else `sample` ×0.65) → `unhaircutValueCents = round(quantityLb × 80 × gradeFactor)` (`harvestBlock:1017-1027`) → lot `valueCents` → `sellPerennialFruitLot` sets `priceCentsPerUnit = round(value/quantity)` and `revenueCents = lot.valueCents` (1186-1196) → one `cash`/`crop_sales` posting (1198-1210) → cash and NAV inventory decrease as the lot is consumed. No caller can pass a price, grade or revenue.

## Refusal / anti-laundering gates

- **Bushel/bunch gate:** a flower/bunch lot presented to the fruit outlet → `FLOWER_BUNCH_ONLY` (`bushelOnlyLotBlock`, 1161-1163).
- **Lot identity:** missing lot, non-perennial `productId`, or `quantity <= 0` → `NO_SUCH_LOT` (1164-1170). Only `isPerennialCropId` product ids (which include `grape`) can settle here.
- **Relabel:** `isFruitInstantSaleBasis` (323-328) refuses a lot whose engine-owned `fruitSaleBasis.saleBasis` was changed from `'instant-sale'` → `INSTANT_SALE_ONLY` (1173-1175). Unstamped legacy lots stay on the published basis.
- **Quality refusal:** `FRUIT_REFUSED_GRADES = ['sample']` (295) → `QUALITY_REFUSED` at sale (1179-1181) and at donation's refused-lot branch, which routes to paid disposal (`community.ts:226-265`).
- **Lien:** `lienSaleGuard` (1182-1185) → `SALE_REQUIRES_LIEN_RELEASE`; no bypass through a caller-supplied release flag.
- **Bad math:** non-positive/non-safe price or revenue → `INVALID_SALE` (1186-1197).

## Gaps (weak outlets / valuation)

- **Lien not universal.** `donate` product branch (`community.ts:1420-1510`) and `disposePerennialFruitLot` (1257-1318) never call `lienSaleGuard`/`lienSaleStatusForLot`. A pledged sound grape lot can be donated for standing, destroying the collateral with no cash minted but no release; a pledged refused lot can be disposed for 2,500¢ (finding F2, High).
- **Refused lot carries NAV.** `computeNav` sums every lot's `valueCents` (`scoring.ts:771-775`); a `sample` lot worth up to 249,600¢/acre (1 acre at the 0.6 clamp: 8000×0.6×80×0.65 = 249,600¢) inflates both NAV bases until disposal (finding F6, Medium).
- **Wrong redirect.** `cropSaleRedirectFor` (`market-sale-redirect.ts:22-56`) advertises `sell_spot`/`sell_direct`/`settle_elevator` for `grape`; none can settle an unquoted fruit lot. The correct outlet appears only in `harvestBlock`'s `saleRedirect:['sell_perennial_fruit']` data (1106) (finding F18, Low).
- **No cold chain.** Fruit lots are instant-sale by design (`FRUIT_INSTANT_SALE_BASIS`, 308-312); `advanceStoredCropQuality` skips lots without `storageQuality`, so holding warm/long cannot change value. This is a disclosed design choice, not a bug; reported as a gap against the prompt's cold-chain failure class (finding F15, Low).

## Regressions

- **Positive:** in-window care + bearing harvest → lot grade US No. 1 at expected value; `sell_perennial_fruit` → one cash posting, lot removed; a liened lot → `SALE_REQUIRES_LIEN_RELEASE`, lot intact; after release one sale settles.
- **Negative:** attempt relabel (`fruitSaleBasis.saleBasis='cooled'`) → `INSTANT_SALE_ONLY`; present `sample` lot at sale/donation → `QUALITY_REFUSED` routed to 2,500¢ disposal; donate a pledged sound lot → current `OK` (fix: lien-check); `sell_product {product:'grape'}` → redirect misses `sell_perennial_fruit` (fix: special-case `isPerennialCropId`).
