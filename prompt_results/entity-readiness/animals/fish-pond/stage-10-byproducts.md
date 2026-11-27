# Stage 10 — Byproducts and pond aftermath

**Verdict: Mostly functional.** Residue mass is retained as a bounded nutrient seam; pond capital survives harvest. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `POND_RESIDUE_LB_PER_FISH=0.1`, `residueLb` persisted | `src/farmbench/engine/animal-enterprises.ts:112`, `:899` | source-verified |
| Pond structure retains resale basis after harvest | `animal-enterprises.ts:671-681`, `:894-900` | source-verified |
| Mortality disposal cost posted | `animal-enterprises.ts:553-566` | source-verified |
| Non-negative stocks / unique pond ids | `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** No separate residue-sale tool; safe exclusion documented in harvest code (`:894-896`).
- **Handler / engine mutation.** Harvest clears fish fields and writes `residueLb` on the pond; structure keeps `resaleValueCents`.
- **Night caller.** Aquaculture night tick.
- **State + invariants.** Residue bounded by survivors; pond ids unique.
- **Observation / alert.** Pond status shows residual state.
- **Ledger / NAV.** Disposal cost posted at mortality; structure value retained.
- **Exact source symbols.** `POND_RESIDUE_LB_PER_FISH` `animal-enterprises.ts:112`; `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` `:110`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Mass balance fingerlings+feed in → harvested fish + mortalities + residues out is represented at source.
- FP-03 (Low): residue is a bounded seam, not a full land-application credit path; document the safe exclusion or add a nutrient credit.
