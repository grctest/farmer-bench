# Stage 5 - Sale gate and price authority

**Prompt claim.** Verify `finishedGoodPriceCentsPerKg` (9,500c/kg) and `finishedGoodSaleGate` are the only authority, that `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and that every outlet enforces the same gate.

**Stage verdict: Partial - the gate is shared, but the outlets do not pay the same price.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| One price authority | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:207-215`) -> 9,500 for `processed_butter` | source-verified | PASS |
| One sale gate | `#finishedGoodSaleGate` (`:533-574`) -> `EXPIRED_PRODUCT` / `TRACEABILITY_INCOMPLETE` / `WITHDRAWAL_ACTIVE` | source-verified | PASS |
| Gate at `sell_direct` | `market-channels.ts:873-889` | source-verified | PASS |
| Gate at `sell_product` | `markets.ts:228-239` | source-verified | PASS |
| Gate at elevator/logistics | `market-system.ts:1611-1623` | source-verified | PASS |
| Gate at specialty | `markets-specialty.ts:970` | source-verified | PASS |
| Gate at community | `community.ts:437-457` | source-verified | PASS |
| `sell_direct` accepts finished goods | `finishedPrice = finishedGoodPriceCentsPerKg(crop)` (`market-channels.ts:514`), direct-channel admission (`:540-548`) | source-verified | PASS |
| `sell_product` accepts finished goods | `markets.ts:914-940`; available via processed stock/lines/batches (`registry.ts:955-977`) | source-verified | PASS |
| Caller price ignored (`sell_direct`) | price/grade keys echoed (`market-channels.ts:920-930`) | source-verified | PASS |
| Caller price ignored (`sell_product`) | price keys echoed (`markets.ts:930-945`) | source-verified | PASS |
| Same payable price at both outlets | `sell_product` pays register (`markets.ts:246-262`); `sell_direct` caps at book (`market-sale-paths.ts:666-690`) | source-verified | FAIL - BL-02 |
| Finished grade priced by the table | `artisan` not in `GRADE_DISCOUNTS` -> 5% default (`grade-discounts.ts:26-90`) | source-verified | FAIL - BL-03 |
| Lien gate on resolved lot | `market-channels.ts:813-825`; `markets.ts:197-201` | source-verified | PASS |

## Outlet comparison (source-derived, 1 kg butter, book 7,918.8c/kg as shipped)

| Outlet | Price authority | Payable |
|---|---|---|
| `sell_product` | register 9,500c/kg | 9,500c/kg |
| `sell_direct` | `min(book 7,918.8, 9,500 x 0.95 x (1+p) x s/100)` | book value always - the register cannot be reached because book is the ceiling |
| elevator/spot | no finished-good quote | not an outlet |

Because butter's book value is well below its register, the direct outlet returns exactly cost: zero margin at any channel premium.

## Findings

- BL-02 (High): direct-channel settlement capped at book value.
- BL-03 (Medium): `artisan` grade gets the 5% unknown-grade haircut at direct.
- BL-08 (Low): `sell_direct` schema admits `product_id`, handler reads `crop`/`cropId` only.
