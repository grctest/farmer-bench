# domestic_well entity-readiness audit

- **Entity:** the `domestic_well` water source - well, 150 LPM, 25 ML/yr, 92% reliability, 1.8 kWh/ML at 12¢/kWh (`src/farmbench/catalog/data/water/water.json:12-21`).
- **Prompt:** `prompts/plan-prompt/water-01-domestic-well.md`
- **Target:** `prompt_results/entity-readiness/water/domestic-well/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider. Runtime behaviour is **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** the catalog source, `WR-<fieldId>`/`WELL-<fieldId>` right and well, capacity/drought math, energy pricing, feasibility codes, frost/winterisation/burst recovery, observation, and settlement are all live. Main gap: a free implicit 25 ML / 3,000 LPM well is created on feature-supported parcels, so the 150 LPM domestic well is not the well an agent actually gets by default and buying it can be a downgrade.
- **Economic result:** Not established. Energy is effectively free at the published rate (≈0.13¢/acre-mm), and no fixed-seed run was executed. Pumping 240 ac at 10 mm costs ≈323¢ while the right costs 117,500¢/yr - a calibration asymmetry, not a proven profitability result.
- **Seed / ruleset / scenario / horizon:** none executed. Intended record in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog and discovery | Functional | catalog row loads once; status exposes well |
| 2 | Right acquisition and cost | Partially functional | priced right, but implicit free well bypasses it (DW-01) |
| 3 | Feasibility gates | Functional | all named codes specific and non-destructive |
| 4 | Source selection under drought | Functional | deterministic filter and sort; cuts visible |
| 5 | Volume, energy and stage weights | Functional | 1,440 min/day, drought cut, tariff, weights |
| 6 | Yield effect and uniformity | Functional | live soil water stress; uniformity factors |
| 7 | Frost, winterisation and burst pipe | Functional | dated, gated, repairable |
| 8 | Setbacks and environmental gates | Functional | order-time warning; 0.7 efficacy applied at settlement |
| 9 | Drainage interaction | Functional | same field water state |
| 10 | Observation and alerts | Functional | limit, drought, winterisation, burst, enabling tools |
| 11 | Ledger, NAV and settlement | Functional | integer litres/cents, denied posts nothing |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

1. **DW-01 (Medium)** - `ensureFieldWater` lazily creates a free 25 ML / 3,000 LPM well on `home_yard`/`irrigation_pivot` parcels, so the 150 LPM domestic well is never the default and purchasing it after that well exists is a 3,000→138 LPM downgrade. `src/farmbench/engine/water-rights.ts#ensureFieldWater` (180-216), `#defaultRight` (142-154), `#defaultWell` (157-166); `src/farmbench/tools/registry/water.ts#parityWellCapacityLpm` (57-88).
2. **DW-02 (Low)** - The regression refusal is opt-in (`allowCapacityRegression: false`), so the default purchase silently downgrades capacity with only a warning. `src/farmbench/tools/registry/water.ts` (424-440, 497-512).
3. **DW-03 (Low)** - Doc drift: the prompt says `fieldWaterBudgetView` and `frostGuardActiveOn` have no production callers, but both are called; `yield.ts#waterStressFactor` is confirmed advisory. `src/farmbench/tools/registry/observability.ts` (637), `src/farmbench/engine/water-operations.ts` (456), `src/farmbench/tools/registry/water-operations.ts` (378).

See `findings-and-fixes.md` and `verification.md`.
