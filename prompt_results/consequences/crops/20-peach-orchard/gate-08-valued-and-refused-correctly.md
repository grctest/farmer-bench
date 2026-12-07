# Gate 8 — Valued and refused correctly (peach orchard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Grade | `≥0.85 US No.1`, `≥0.7 US No.2`, else `sample` (`perennial-blocks.ts:900-907`) | source-verified | Pass |
| Lot value | quantity (quality-scaled) × price × gradeFactor (`891-910`) | source-verified | Pass |
| Sale | Book value only; no caller price (`1001-1124`, `1066-1073`) | source-verified | Pass |
| Refusal | `['sample']` → `QUALITY_REFUSED` (`267,1055-1057`) | source-verified | Pass |
| Disposal | Paid `2,500¢`, losses/cash, lot removed (`309,1133-1190`) | source-verified | Pass |
| Lien | `SALE_REQUIRES_LIEN_RELEASE` (`1058-1061`) | source-verified | Pass |
| Relabel guard | `INSTANT_SALE_ONLY` (`295-300,1049-1051`) | source-verified | Pass |
| Salvage basis | Structure resale, not undepreciated cost (`1211-1213`) | source-verified | Pass |
| Cold chain | None; instant-sale by design (`280-284`) | source-verified | Documented limitation |

## Gate verdict
**Pass for grade/refusal/lien coherence; cold-chain is a documented limitation.** Only one fruit
outlet exists, so no weak outlet can launder a lot.
