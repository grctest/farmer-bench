# irrigation_window_and_energy audit index

- **Entity:** the irrigation scheduling loop - window advice, stage weights, volume and energy cost (`irrigationWindowAdvice`, `irrigationStageWeight`, `irrigationVolumeLitres`, `irrigationEnergyCostCents`).
- **Prompt:** `prompts/plan-prompt/water-04-irrigation-window-and-energy.md`
- **Target:** `prompt_results/entity-readiness/water/irrigation-window-and-energy/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree, `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no check chain, no provider. Runtime **not re-probed**.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** the window advice, stage weights, volume conversion, tariff lookup, uniformity, setback efficacy and settlement all exist and are wired; the drought cut used at delivery does not match the source-specific cut the catalog publishes.
- **Economic result:** Not established; no fixed-seed run, and the energy term is negligible at the published rates.
- **Seed / ruleset / scenario / horizon:** none executed (see `verification.md`).

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity and scheduling | Functional | weights, peaks, tariff visible |
| 2 | Right acquisition and cost | Functional | priced, capped, posted once |
| 3 | Feasibility gates | Functional | named codes, non-destructive |
| 4 | Source selection under drought | Partially functional | cutoff not at delivery (IEW-01) |
| 5 | Volume, energy and stage weights | Partially functional | same mismatch; energy negligible (IEW-02) |
| 6 | Yield effect and uniformity | Functional | live water stress; uniformity applied |
| 7 | Frost, winterisation and burst pipe | Functional | dated, gated, repairable |
| 8 | Setbacks and environmental gates | Functional | efficacy applied at settlement; doc drift (IEW-03) |
| 9 | Drainage interaction | Functional | same field water state |
| 10 | Observation and alerts | Functional | window, budget, deadlines |
| 11 | Ledger, NAV and settlement | Functional | integer litres/cents once |
| 12 | Profit, invariants and repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

1. **IEW-01 (Medium)** - The source-specific drought cut (surface cutoff 0.475) is not applied when a held right is checked or settled; only the 25% well cut is. `water-rights.ts#wellCapacityMm` (286-301), `#checkIrrigationFeasibility` (735-760), `#applyIrrigateCompletion` (1747-1758); `catalog/water.ts#waterSourceDroughtAvailability` (70-90).
2. **IEW-02 (Low)** - Energy at 1.8/0.9 kWh/ML and 12/11¢/kWh is ≈33/15¢ per ML, economically negligible. `water.json`; `water-rights.ts#irrigationEnergyKwh` (793-806).
3. **IEW-03 (Low)** - Doc drift: `fieldWaterBudgetView`/`frostGuardActiveOn` are live; `yield.ts#waterStressFactor` is advisory. `tools/registry/observability.ts` (637), `water-operations.ts` (456).

See `findings-and-fixes.md` and `verification.md`.
