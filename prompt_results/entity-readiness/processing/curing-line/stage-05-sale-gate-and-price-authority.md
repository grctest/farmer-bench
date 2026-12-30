# Stage 5 — Sale gate and price authority

## Verdict

Partial (source-verified). `finishedGoodPriceCentsPerKg` (3,000¢/kg) and `finishedGoodSaleGate` are the only price/eligibility authority, both `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and every secondary outlet re-checks the same gate. However, the finished lot's persisted grade (including a downgraded source grade) is never priced by either outlet: a downgraded batch still realises the flat 3,000¢/kg (F-02).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Price register | `finishedGoodPriceCentsPerKg('processed_curing') = 3000` | static profile | both outlets | no caller price read | n/a | no price field persisted on the lot | status `salePriceCentsPerKg`, observation `registerPriceCentsPerKg` | n/a | `value-added-processing.ts:211-220, 134-153` | source-verified | Pass |
| Sale gate | `finishedGoodSaleGate`: batch `spoiled`/expired → `EXPIRED_PRODUCT`; missing source or incomplete traceability → `TRACEABILITY_INCOMPLETE`; persisted withdrawal → `WITHDRAWAL_ACTIVE` | called by every outlet | n/a | read-only | n/a | reads persisted batch + lot only | status/alert show spoiled/expired | n/a | `value-added-processing.ts:667-720` | source-verified | Pass |
| `sell_direct` | phase `M/A/E`, `markets`, order 78; schema carries `crop`, `quantity`/`qty`, `lot_id`, `channel`, plus price keys | always available; channel must be `direct`/`contract` | `sell_direct` | accepts `processed_*` via `finishedPrice !== undefined`; prices through `settledLotPriceCents` with `bookValueIsCostBasisOnly` | n/a | no new state except sale/inventory/cash/standing | finished lot register price | cash debit via `sellSpotLot`; `recordBuyerSale` standing | `src/farmbench/tools/registry/market-channels.ts:499-560, 620-720, 890-930, 1260-1380` | source-verified | Pass with F-02 |
| `sell_product` | phase `M/A/E`, `markets`, order 52; available without livestock when a value-added line/batch or processed lot exists | `availableToolsForState` at `registry.ts:1092-1124` | `sell_product` → `sellFinishedGoodLot` | chooses first saleable lot, applies gate, calls `sellSpotLot` with register price | n/a | inventory/cash/standing | status | `sellSpotLot` posts cash/crop-sales | `src/farmbench/tools/registry/markets.ts:165-315, 1372-1425` | source-verified | Pass with F-02, F-06 |
| Caller price rejected | `priceCents`, `priceCentsPerKg`, `price_per_kg` | schema includes them; `IGNORED_SALE_PRICE_ARGS`/`FINISHED_GOOD_PRICE_ARGS` | both handlers | never read; echoed in `ignoredArgs` | n/a | no mutation | n/a | no caller mark in ledger | `markets.ts:154-163, 1400-1405`; `market-channels.ts:980-1000` | source-verified | Pass |
| Secondary-outlet parity | `settle_specialty_contract`, `place_limit_order` Night fill, `donate` | n/a | markets-specialty / market-system / community | each calls `finishedGoodSaleGate` before settlement | limit orders settle at Night | gates before any posting | n/a | n/a | `markets-specialty.ts:1006-1022`; `market-system.ts:1793-1802`; `community.ts:410-445` | source-verified | Pass (hints: F-05) |
| Grade pricing | finished lot grade (`cured`, or source/downgrade) | n/a | `sellFinishedGoodLot`, `sell_direct` | `sell_product` applies grade only to flower goods; `sell_direct` omits `grade` for non-flower finished goods | n/a | finished grade persisted on lot only | status shows grade | flat 3,000¢/kg regardless of grade | `markets.ts:215-235`; `market-channels.ts:1279-1323`; `grade-discounts.ts` | source-verified | **Fail (F-02)** |
| Channel eligibility | `direct` channel accepts finished goods regardless of `crop_ids` | `channel.crop_ids` check has a `finishedPrice !== undefined && channel.channel_type === 'direct'` bypass | `sell_direct` | n/a | n/a | n/a | n/a | n/a | `market-channels.ts:565-580` | source-verified | Note (intentional per code comment; restricts channel list to reality) |

## Trace narrative

1. `finishedGoodPriceCentsPerKg('processed_curing')` returns `PROCESSING_LINES.curing.salePriceCentsPerKg = 3000`.
2. `sell_direct`: `finishedPrice` is set; the channel's crop-id restriction is bypassed for a direct channel; `directSalePriceCents` applies the channel premium scaled by standing; `settledLotPriceCents` sees `cropId: 'processed_curing'` (from `lotQualityPricingInputs`) and sets `bookValueIsCostBasisOnly = true`, so the payable is the engine quote, not the book; `sellSpotLot` posts cash/crop sales.
3. `sell_product`: routes to `sellFinishedGoodLot`, filters saleable lots with both `finishedGoodSaleGate` and `gradedLotSaleGate`, checks lien and traceability, then `sellSpotLot` with the register price.
4. Caller price keys are never read; both handlers echo them in `ignoredArgs`.
5. Secondary outlets (`settle_specialty_contract`, Night limit-order fill, donation) call `finishedGoodSaleGate` before any settlement, so the expiry/withdrawal/traceability gate is uniform.
6. The one gap is grade: the finished lot stores a grade and the batch stores `sourceGrade`, but neither outlet maps that grade to the register price for a non-flower finished good (F-02).

## Findings

- F-02 (High): downgraded finished lots still realise the flat 3,000¢/kg.
- F-05 (Medium): expired-lot recovery hints are wrong/missing.
- F-06 (Medium): `sell_product` ignores a supplied `lot_id`.

