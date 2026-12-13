# river_surface_right audit index

- **Entity:** `river_surface_right` - surface source, 420 LPM, 80 ML/yr, 75% reliability, 0.9 kWh/ML at 11¢/kWh (`src/farmbench/catalog/data/water/water.json:16-24`).
- **Prompt:** `prompts/plan-prompt/water-02-river-surface-right.md`
- **Target:** `prompt_results/entity-readiness/water/river-surface-right/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree, `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no check chain, no provider. Runtime **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** catalog identity, right purchase with a drought refusal, reliable flow, status readout, stage weighting, energy posting, setbacks, frost/winterisation/burst recovery and settlement exist. The gap is the drought cutoff: it gates selection and purchase but not delivery from a held right.
- **Economic result:** Not established; no fixed-seed run, and the energy term is negligible at the published rate.
- **Seed / ruleset / scenario / horizon:** none executed (see `verification.md`).

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog and discovery | Functional | loads once; 315 LPM reliable flow; cutoff visible |
| 2 | Right acquisition and cost | Partially functional | priced, expired, capped; implicit well (RS-02) |
| 3 | Feasibility gates | Functional | all named codes specific and non-destructive |
| 4 | Source selection under drought | Partially functional | deterministic; cutoff not applied to delivery (RS-01) |
| 5 | Volume, energy and stage weights | Partially functional | same mismatch (RS-01); energy negligible (RS-03) |
| 6 | Yield effect and uniformity | Functional | live soil water stress; uniformity factors |
| 7 | Frost, winterisation and burst pipe | Functional | dated, gated, repairable |
| 8 | Setbacks and environmental gates | Functional | order warning; 0.7 efficacy at settlement; doc drift (RS-04) |
| 9 | Drainage interaction | Functional | same field water state |
| 10 | Observation and alerts | Functional | limit, cut, deadline, enabling tools |
| 11 | Ledger, NAV and settlement | Functional | integer litres/cents; denial posts nothing |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

1. **RS-01 (High)** - The surface drought cutoff (0.475) is not applied to a held right's feasibility or settlement; only the 25% well cut is. `src/farmbench/engine/water-rights.ts#wellCapacityMm` (286-301), `#checkIrrigationFeasibility` (735-760), `#applyIrrigateCompletion` (1747-1758); `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability` (70-90).
2. **RS-02 (Medium)** - A free implicit 25 ML / 3,000 LPM well bypasses the surface right on feature parcels. `src/farmbench/engine/water-rights.ts#ensureFieldWater` (180-216), `#defaultWell` (157-166).
3. **RS-03 (Low)** - Energy economics are negligible at 0.9 kWh/ML and 11¢/kWh (≈0.06¢/acre-mm). `src/farmbench/catalog/data/water/water.json:16-24`.
4. **RS-04 (Low)** - Doc drift: `fieldWaterBudgetView`/`frostGuardActiveOn` are live though the prompt says they have no callers; `yield.ts#waterStressFactor` is advisory. `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456).

See `findings-and-fixes.md` and `verification.md`.
