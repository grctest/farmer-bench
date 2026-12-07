# Gate 8 — Valued and refused correctly (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Grade | `≥0.85 US No.1`, `≥0.7 US No.2`, else `sample` (`perennial-blocks.ts:900-907`) | source-verified | Pass |
| Unhaircut value | quality-scaled quantity × price × gradeFactor (`891-910`) | source-verified | Pass |
| Haircut | `provisional` only for strawberry; `fastBearingProvisionalHaircutPct()` reads `SOURCE_REGISTER` tolerance (`187-203`); value `= round(unhaircut × (1 - haircut/100))` (`937-946`) | source-verified | Pass |
| Register constant | `perennial-fast-bearing-yield-price`, `tolerancePct: 50` (`src/farmbench/catalog/source-register.ts:1422-1437`) | source-verified | Pass |
| Sale | Book value only; no caller price (`1001-1124`, `1066-1073`) | source-verified | Pass |
| Refusal | `['sample']` → `QUALITY_REFUSED` (`267,1055-1057`) | source-verified | Pass |
| Disposal | Paid `2,500¢`, losses/cash, lot removed (`309,1133-1190`) | source-verified | Pass |
| Lien | `SALE_REQUIRES_LIEN_RELEASE` (`1058-1061`) | source-verified | Pass |
| Relabel guard | `INSTANT_SALE_ONLY` (`295-300,1049-1051`) | source-verified | Pass |
| Salvage basis | Structure resale (`1211-1213`) | source-verified | Pass |
| Cold chain | None; instant-sale by design (`280-284`) | source-verified | Documented limitation |

## Haircut arithmetic (1 acre, open_center, age 1, pruned)
`quantity = round(1 × 14,000 × 0.917 × 1) = 12,838 lb`; grade US No.1 → gradeFactor 1;
`unhaircut = 12,838 × 110 = 1,412,180¢`; `haircut 50` → `value = round(1,412,180 × 0.5) = 706,090¢`.
The sale data reports `provisionalUnhaircutValueCents: 1,412,180` but cash is `706,090¢`.

## Gate verdict
**Pass for coherence:** the haircut is engine-owned, not a caller argument, and no outlet pays
the unhaircut value. Cold-chain absence is documented. One semantic wrinkle is recorded as
STRAWBERRY-L5 (tolerance used as a discount).
