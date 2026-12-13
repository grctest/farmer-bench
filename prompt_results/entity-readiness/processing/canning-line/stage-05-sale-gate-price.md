# Stage 5 - Sale gate and price authority

**Prompt claim.** Verify `finishedGoodPriceCentsPerKg` (1,200c/kg) and `finishedGoodSaleGate` are the only authority, that `sell_direct` and `sell_product` accept `processed_*` lots and ignore caller prices, and that every outlet enforces the same gate.

**Stage verdict: Partial - shared gate, different payable price.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| One price authority | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:207-215`) -> 1,200 | source-verified | PASS |
| One sale gate | `#finishedGoodSaleGate` (`:533-574`) | source-verified | PASS |
| Gate at `sell_direct` | `market-channels.ts:873-889` | source-verified | PASS |
| Gate at `sell_product` | `markets.ts:228-239` | source-verified | PASS |
| Gate at elevator/logistics | `market-system.ts:1611-1623` | source-verified | PASS |
| Gate at specialty/community | `markets-specialty.ts:970`, `community.ts:437-457` | source-verified | PASS |
| `sell_direct` accepts finished goods | `market-channels.ts:514`, `:540-548` | source-verified | PASS |
| `sell_product` accepts finished goods | `markets.ts:914-940`; availability `registry.ts:955-977` | source-verified | PASS |
| Caller price ignored | `market-channels.ts:920-930`; `markets.ts:930-945` | source-verified | PASS |
| Same payable price at both outlets | `sell_product` register (`markets.ts:246-262`) vs `sell_direct` `min(book, quote)` (`market-sale-paths.ts:666-690`) | source-verified | FAIL - CN-02 |
| Grade priced by the table | `preserved` missing -> 5% default (`grade-discounts.ts:26-90`) | source-verified | FAIL - CN-04 |
| Lien gate on resolved lot | `market-channels.ts:813-825`; `markets.ts:197-201` | source-verified | PASS |

## Outlet comparison (source-derived, 1 kg canned goods, book 762.7c/kg named labour)

| Outlet | Price authority | Payable |
|---|---|---|
| `sell_product` | register 1,200c/kg | 1,200c/kg |
| `sell_direct` | `min(762.7, 1,200 x 0.95 x (1+p) x s/100)` | 762.7c/kg - exactly cost, at any premium |
| elevator/spot | no finished-good quote | not an outlet |

The direct outlet's advertised premium is structurally swallowed for canning because book value is far below the register.

## Findings

- CN-02 (High): direct-channel settlement capped at book value.
- CN-04 (Medium): `preserved` grade gets the 5% unknown-grade haircut.
- CN-09 (Low): `sell_direct` schema admits `product_id`; handler reads `crop`/`cropId` only.
