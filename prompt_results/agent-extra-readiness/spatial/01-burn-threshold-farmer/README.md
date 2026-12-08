# Burn-threshold farmer audit

Lens: per-cell burn thresholds match the legacy scalars and never mean-dilute partial coverage. Fixed setup: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged)

### Enhancement pass
Re-verified all eight findings against current source: 7 confirmed, 1 corrected (P1-L2: wrong path, and the P/K and N-slope rows are stale too), 0 invalidated, 1 new (Low: M/A/E ticks make `get_grid_status` report `fieldQDay: 1` and an empty `qDayByZone` instead of the last Night close). Counts: 7/1/0/1. The original verdict stands.

The burn math is genuinely shared: the legacy scalar path and the grid kernel both call `burnFactorsForSoil` (`crop-nutrients.ts:287`, `spatial/kernels.ts:155`), and per-cell burn feeds `qDay` → harvest yield and zone NAV. But an over-application made through the public tool surface cannot raise the raster nutrient pools the grid burn reads, the grid kernel discards its nutrient uptake result, and the zone roll-up averages burned cells with neutral unworked cells. The threshold table itself has no live caller.

## Technical vs economic result

- Technical: thresholds are single-sourced in code, but the agent-driven burn loop is not end-to-end. Per-cell `nutrientQuality` is computed from static, allocation-seeded rasters; no tool writes them after allocation.
- Economic: `qDay` does reach `gridQualityFactorFor` at harvest (`crop-completion-harvest.ts:426`) and zone NAV (`realism/zone-nav.ts:54`), so a seeded burn can move value. A burn caused by the agent's fertilizer pass cannot, because that pass writes `zoneSoils`, not the rasters.

## Index

- [stage-1-orientation.md](stage-1-orientation.md) — what the agent can see before acting
- [stage-2-threshold-table.md](stage-2-threshold-table.md) — the threshold table vs legacy triggers
- [stage-3-burn-evaluation.md](stage-3-burn-evaluation.md) — per-cell burn vs scalar burn
- [stage-4-partial-coverage.md](stage-4-partial-coverage.md) — `workedFraction` and the no-dilution claim
- [stage-5-live-callers.md](stage-5-live-callers.md) — who calls the burn helpers
- [stage-6-ruleset-gating.md](stage-6-ruleset-gating.md) — gating and documentation
- [stage-7-damage-settlement.md](stage-7-damage-settlement.md) — burn into quality, yield, NAV
- [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) — is the guarantee observable
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
- [verification.md](verification.md) — what was and was not verified
