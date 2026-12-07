# Stage 8 — Profit, invariants and repeatability

Goal: reconcile spray cost vs yield, repeat a season, confirm invariants.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Chemical cost (catalog) | `crop_protection.json`; `input-market.ts:812-831` | source-verified |
| Inventory value consumed | `crop-operations.ts:847-919` | source-verified |
| Ledger posts once at completion | `crop-operations.ts:883-919` | source-verified |
| Residues survive settlement | `crop-completion-harvest.ts:642-666`; prompt note | source-verified / historical |
| Invariants cover spray state | `state/invariants.ts` (spray/REI/plant-back fields) | source-verified (existence) |
| Per-SKU economics | no SKU-attributable P&L path found | source-verified (absence) |

## Arithmetic (source-derived)

- Cost = unit price × applied litres (`rate × acres`), with bulk discount. Efficacy scales pest/disease control into yield; damage, carryover and resistance are priced negatives. There is no per-product revenue line, so SKU payback cannot be computed from published state alone.

## Assessment

Posting is at-most-once and residues persist into settlement. Economic attribution is missing (**CP-02**). Second-season persistence not probed. Stage verdict: **partially functional / not economically verifiable**.
