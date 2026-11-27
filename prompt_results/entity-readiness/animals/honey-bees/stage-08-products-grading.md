# Stage 8 — Products and quality grading (honey)

**Verdict: Mostly functional.** Grade bands and multipliers are state-derived and consumed at settlement. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Grade A ≤18.6% moisture & ≥90% purity; B ≤20/≥80; C ≤22 | `src/farmbench/engine/apiary-quality.ts:123-175` | source-verified |
| Multipliers 1.0/0.9/0.72/0.4 (incl. processing) | `apiary-quality.ts:159-164` | source-verified |
| `honeyGradeFromHiveState` from persisted moisture/purity/residue/smoke/health | `apiary-quality.ts:650-668` | source-verified |
| Smoke taint ≥55 downgrades | `apiary-quality.ts:46`, `:78-83`, `:155-158`; `bees.ts:776` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=harvest/grade/storage`; no caller grade or multiplier accepted at settlement.
- **Handler / engine mutation.** Harvest creates a graded honey lot with `honeyGradeFromHiveState`; residues or smoke taint force `processing`/lower grade.
- **Night caller.** Apiary night tick updates storage/taint.
- **State + invariants.** `honeyGrade`, `honeyMoisturePct`, `smokeTaintPct`, `chemicalResidueViolation` persist.
- **Observation / alert.** Grade and issues published.
- **Ledger / NAV.** Graded price multiplier applied at sale (`honeyQualityMultiplier`, `registry-livestock-sales.ts:511`).
- **Exact source symbols.** `honeyGrade` `apiary-quality.ts:123`; `honeyGradeFromHiveState` `:650`; `SMOKE_TAINT_ONSET_INDEX` `:46`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Higher grade earns more via multiplier at settlement; smoke-tainted honey is downgraded, not merely warned. Pass.
- Processing trigger from residues is real (`grade='processing'`). Pass.
