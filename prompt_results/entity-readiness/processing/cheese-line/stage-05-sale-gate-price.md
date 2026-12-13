# Stage 5 - Sale gate and price authority

**Prompt claim.** Verify `finishedGoodPriceCentsPerKg` (8,500c/kg) and `finishedGoodSaleGate` are the only authority, that `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and that every outlet enforces the same gate.

**Stage verdict: Partial - the gate is shared, but the two outlets do not pay the same price.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| One price authority | `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:207-215`) returns 8,500 for `processed_cheese` (via `PROCESSING_LINES`) | source-verified | PASS |
| One sale gate | `#finishedGoodSaleGate` (`:533-574`): `EXPIRED_PRODUCT`, `TRACEABILITY_INCOMPLETE`, `WITHDRAWAL_ACTIVE` | source-verified | PASS |
| Gate at `sell_direct` | `src/farmbench/tools/registry/market-channels.ts:873-889` | source-verified | PASS |
| Gate at `sell_product` | `src/farmbench/tools/registry/markets.ts:228-239` | source-verified | PASS |
| Gate at elevator/logistics | `src/farmbench/engine/market-system.ts:1611-1623` | source-verified | PASS |
| Gate at specialty outlet | `src/farmbench/tools/registry/markets-specialty.ts:970` | source-verified | PASS |
| Gate at community outlet | `src/farmbench/engine/community.ts:437-457` | source-verified | PASS |
| `sell_direct` accepts finished goods | `finishedPrice = finishedGoodPriceCentsPerKg(crop)` (`market-channels.ts:514`); channel-type check admits a direct channel for a finished good (`:540-548`) | source-verified | PASS |
| `sell_product` accepts finished goods | `markets.ts:914-940` routes `processed_*` to `sellFinishedGoodLot`; tool available while processed stock/lines/batches exist (`registry.ts:955-977`) | source-verified | PASS |
| Caller price ignored at `sell_direct` | `FINISHED_GOOD_PRICE_ARGS` + `IGNORED_SALE_PRICE_ARGS` + grade are echoed as `ignoredArgs` (`market-channels.ts:920-930`) | source-verified | PASS |
| Caller price ignored at `sell_product` | `FINISHED_GOOD_PRICE_ARGS` echoed (`markets.ts:930-945`) | source-verified | PASS |
| Same payable price at both outlets | `sell_product` settles at the register price (`markets.ts:246-262`); `sell_direct` settles through `settledLotPriceCents` with `valueCents: lot.valueCents`, which caps payable at book value per unit (`market-sale-paths.ts:666-690`) | source-verified | FAIL - CL-02 |
| Finished grade priced by the grade table | `directEffectiveGrade` -> `finishedGoodSaleGrade` returns lot grade `artisan` (`market-channels.ts:148-160`, `:182`); `GRADE_DISCOUNTS['artisan']` is undefined so `DEFAULT_GRADE_DISCOUNT` 0.05 applies (`grade-discounts.ts:26-79`, `:84-90`) | source-verified | FAIL - CL-03 |
| Lien gate on the resolved lot | `lienSaleStatusForLot(state, lot.id)` (`market-channels.ts:813-825`; `markets.ts:197-201`) | source-verified | PASS |
| Buyer-standing/contract review gates | `market-channels.ts:486-512`; `markets.ts:181-190` | source-verified | PASS |

## Outlet price comparison (source-derived, same 10 kg `processed_cheese` lot, book 4,728.1c/kg)

| Outlet | Price authority | Payable |
|---|---|---|
| `sell_product` | register 8,500c/kg | 8,500c/kg |
| `sell_direct` (direct channel, premium p, standing s) | `min(book 4,728.1, 8,500 x 0.95 x (1+p) x s/100)` | book value whenever the channel quote exceeds it; the register is unreachable because the book is the ceiling |
| elevator/spot | finished goods are not bushel crops; the gate runs but no finished-good quote is produced | not a finished-good outlet |

The direct channel therefore cannot pay more than the lot cost, while `sell_product` pays the register. For cheese the cap binds only at a channel premium above ~3% (book is below the register); for lines whose book is below the register it binds immediately (see the canning/freezing/curing audits).

## Findings

- CL-02 (High): direct-channel settlement capped at book value.
- CL-03 (Medium): `artisan` missing from `GRADE_DISCOUNTS` applies a 5% unknown-grade haircut at direct.
- CL-08 (Low): `sell_direct` schema admits `product_id` but the handler reads only `crop`/`cropId`.
