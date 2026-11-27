# Stage 2: Quality

Does `maltingBarleyQuality` compute the spec from real crop state, not a displayed label?

## Design intent

lat.md/crops#Crop quality and rotation memory: N programme and timing form persisted quality.

## Source-verified evidence

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1560-1600`) takes persisted protein/moisture/germination/cumulativeQuality; band constants `MALTING_PROTEIN_BAND_PCT` (`:1534`) and `MALTING_DON_REJECT_RISK_PCT` (`:1536`).
- Live caller `src/farmbench/engine/crop-completion.ts:1816-1823` feeds `barleyProteinPctFromNitrogen` output (`:1806-1814`) plus seed germination and stand quality, then persists `maltingGrade` and `proteinPct` into `harvestReport` (`:2250-2275`).
- Settlement reads those persisted fields, not a caller label; caller `proteinPct`/`moisturePct`/`germinationPct` args are ignored (`markets-specialty.ts:1424-1427`).

## Verdict

WORKS — quality is formed from real field/N state and persisted before any sale.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
