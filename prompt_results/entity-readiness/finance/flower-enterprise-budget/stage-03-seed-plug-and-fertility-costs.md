# Stage 03 — Seed/plug and fertility costs

Verify a real source-derived seed/fertility cost stack with single posting and no caller zero-cost. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Catalog costs | economics.ts:89 `seedCostCentsPerAcre`, :123 `nitrogenCostCentsPerAcre` | source-verified | paper basis |
| Application | `fertilizerNutrientApplication`, `applyCropNutrientUptake` post expenses | source-verified | live generic |
| Single post | ledger.ts `postLedgerEntry` posts seed expense once on delivery | source-verified | live |
| Per-cut link | no flower-cut cost key exists in `FlowerCuttingState` | source-verified | absent |

## End-to-end trace

- **Exposed**: input/nutrient tools
- **Reachable**: seed/fertility inputs available
- **Executed**: expenses posted at application
- **Effective**: costs reach the ledger, but not a cut keyed budget
- **Observable**: ledger rows visible
- **Settled / durable**: posted once
- **Repeatable**: no caller zero-cost path

## Verdict

Partially functional. Finding: FBE-04 (Medium).
