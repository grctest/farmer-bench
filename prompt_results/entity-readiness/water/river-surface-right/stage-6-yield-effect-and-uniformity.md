# Stage 6 — Yield effect and uniformity (river surface right)

Verdict: **Partially functional** [source-verified].

- Live `soil.ts#waterStress` reaches yield; `yield.ts#waterStressFactor` is advisory with no production caller.
- `pivotUniformityFactor`, `inspect_pivot`, VRI factor and noisy sensor advice are wired; a clogged pivot costs retained water and yield.
- **Gap WATER-C (Medium)**: for a held surface right, the drought cutoff is not applied at feasibility or settlement (prompt RS-01/IEW-01); the agent pays for water it would not have been granted under the catalog's own availability rule.
- Trace: `water-rights.ts#pivotUniformityFactor`, `catalog/water.ts:63-79`.
