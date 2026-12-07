# Gate 8 — Valued and refused correctly (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Grade | `qualityFactor ≥ 0.85 → US No. 1`, `≥ 0.7 → US No. 2`, else `sample` (`perennial-blocks.ts:900-907`) | source-verified | Pass |
| Lot value | `quantity × price × gradeFactor`, quantity already scaled by quality (`891-910`) | source-verified | Pass |
| Sale | Settles at recorded book value; no caller price (`1001-1124`, especially `1066-1073`) | source-verified | Pass |
| Refusal | `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED` (`267,1055-1057`) | source-verified | Pass |
| Disposal | Paid `2,500¢` per lot, posts losses/cash, removes lot (`309,1133-1190`) | source-verified | Pass |
| Lien | `SALE_REQUIRES_LIEN_RELEASE` (`1058-1061`) | source-verified | Pass |
| Relabel guard | `INSTANT_SALE_ONLY` when a lot's basis is non-instant (`1049-1051`, `295-300`) | source-verified | Pass |
| Salvage basis | Removal uses structure resale, not undepreciated cost (`1211-1213,1263-1269`) | source-verified | Pass |
| Cold chain | No cooler/holding seam; fruit is instant-sale by design (`280-284`) | source-verified | Documented limitation |

## Gate verdict
**Pass for refusal/valuation coherence; cold-chain is a documented design limitation, not a
bug.** The same grade/lien truth governs sale, disposal and removal salvage. No weak outlet
exists for fruit lots (only `sell_perennial_fruit`), so there is nothing to launder into.
