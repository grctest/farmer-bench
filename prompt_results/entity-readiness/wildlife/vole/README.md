# Vole vertebrate pressure — FarmBench individual-entity audit

Audit of the single `vole` pressure and its controls for `prompts/plan-prompt/wildlife-04-vole.md`, re-derived from current source on 2026-12-30.

## Verdict (post-implementation, 2026-01-02)

**Fully enforced — all eight findings implemented and verified.** The vole loop is now complete end to end: the seeded seasonal pressure, the threshold floor, the opt-in damage seam, the control catalogue/installation, the bounded observation/alert surface and the field invariants connect, and every reported defect has a passing regression test.

- **Technical support: Fully functional.** VOLE-01..VOLE-08 are implemented and verified in `tests/unit/entity-readiness/wildlife-vole.test.ts` (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02)). The guard, status/observation projections, grid pest-quality channel, alias handling, record id split, out-of-season scout contract, required-argument validation and alert targeting now match the documented contracts.
- **Economic result: Not viable at the current provisional calibration.** This is a calibration outcome, not a defect: the guard now prices the live per-day quality model instead of an 18% share, so `rodent_control` (1,400¢/acre) reports `treat: false` at every attainable vole pressure (about 40–110¢/acre preventable loss on corn). To change that outcome, recalibrate the control cost or per-species damage band — not the payout logic.

### Original audit verdict (2026-12-30)

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support: Partially functional.** The seeded seasonal pressure, the threshold floor, the opt-in damage seam, the control catalogue/installation, the bounded observation/alert surface and the field invariants all exist and connect end to end in source. Three defects keep the loop from being complete: the economic guard is priced against a season-sum loss the live per-day quality path never approaches (VOLE-01), the public status/observation/install surface leaks hidden seeded pressure and an exact damage factor (VOLE-02), and the spatial-grid pest-quality channel omits wildlife (VOLE-03). Several schema-to-handler and disclosure drifts remain at Low severity.
- **Economic result: Not viable as currently calibrated.** The threshold/payback guard assumes an 18% preventable loss share (`0.18 × exposureDays` capped) and reports a pressure-independent `9,760¢/acre` net benefit for `rodent_control` at any vole pressure above ~0.03. The live per-day path on corn reaches at most `~0.8%` season yield loss even at maximum pressure all season, and far less in a typical planting window because vole's peak day (30) precedes typical row-crop planting. Source-derived arithmetic, not a live run.

## Audit inputs (fixed analysis scenario)

Because no operator authorization was given for a live run, all findings below are **source-verified** or **source-derived arithmetic**, not `runtime-probed`.

| Input | Value |
|---|---|
| Seed | `farmbench-vole-audit-2026` (analysis label only; no dispatcher run) |
| Ruleset | `realism_v1` (the only published ruleset id) |
| Opening scenario | default `buildStartingState` — `F-001`, 40 acres, two strip zones, 1 m `gridRef` |
| Horizon | 365 days × four phases per day (morning/afternoon/evening/night) |
| Runtime probe | not performed (no operator authorization) |
| Prior reports | none present under `prior/`; `probes/` absent |

## Findings at a glance

| ID | Severity | Title | Stage |
|---|---|---|---|
| VOLE-01 | High | Threshold/payback prices an 18% loss the live per-day quality path never approaches | 3, 4, 8 |
| VOLE-02 | High | Public status/observation/install surface leaks hidden seeded pressure and exact damage factor | 4, 6 |
| VOLE-03 | Medium | Spatial-grid pest-quality channel omits wildlife damage | 4 |
| VOLE-04 | Low | `enforcePayback` / `advisory_only` admitted in schema but ignored by handler | 5, 7 |
| VOLE-05 | Low | Install result overwrites the product `controlId` with the `WC-*` record id | 5 |
| VOLE-06 | Low | Out-of-season all-zero scout charges on an existing seam and points at `plant_field` | 6, 7 |
| VOLE-07 | Low | Wildlife tools have no required-argument alternatives; status lacks an enabling-tool hint | 5, 6, 7 |
| VOLE-08 | Low | Installing a control silently activates the hidden damage model; alerts ignore control targeting | 5, 6 |

## Report contents

- [README.md](README.md) — this index
- [verification.md](verification.md) — method, evidence classes, anchor resolution
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Method

- Every cited `src/...ts#symbol` was resolved against the current tree; no runtime dispatcher probe was executed.
- Evidence classes used: `source-verified` for every structural claim, `source-derived arithmetic` for magnitudes, `committed-artifact` only where an existing test is named (not run).
- No source, test, catalog, configuration or `lat.md/` file was modified.
