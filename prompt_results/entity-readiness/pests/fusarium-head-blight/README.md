# FarmBench entity-readiness audit — `fusarium_head_blight`

Audit of the single disease entity `fusarium_head_blight` (winter wheat, barley; 5/30 °C; 400 degree-days; 15 h leaf wetness; 2,400¢/acre control; 0.6 efficacy; 0.3 max loss) for prompt
`prompts/plan-prompt/pest-05-fusarium-head-blight.md`.

Report re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.
This is a **source-only** audit: no fixed-seed dispatcher probe was executed.

## Verdict (after implementation, 2026-01-02)

**Fully functional — all nine findings implemented and verified**

- **Technical support:** every finding in [findings-and-fixes.md](findings-and-fixes.md) is closed and covered by the new regression suite `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` (17 tests, 0 fail). Winter wheat now stamps DON on the whole-field harvest path, owns a crop-bound spray-window alert, settles the profile's own 0.3 loss band, explains the head-blight haircut on the harvest `explain` block, is not POLLINATOR-refused at flowering, bounds its persisted pressure telemetry, and credits a rained-off head spray only the share of its deposit that survived the rainfast window.
- **Economic result:** the settlement band, treatment charge (2,400 ¢/acre), and efficacy (0.6) are now one published number from `PEST_PROFILES.fusarium_head_blight`; a fixed-seed 365-day dispatcher season was still not run (out of scope for this implementation pass), so per-entity profitability remains **unprobed**, not unverified in source.
- **Residual advisory gap (not a defect):** no published beneficial organism targets a fungal disease, so `release_beneficials` is refused `INCOMPATIBLE_BENEFICIAL` on wheat/barley by design (F-08). `pestDailyGrowth` remains an advisory helper with no production caller.

## Verdict (audit, 2026-12-29)

**Partially functional** (pre-implementation snapshot)

- **Technical support:** the profile, pressure model, advisory/observation surface, spray booking gate, harvest settlement and DON/mycotoxin path are present and wired in current source. Gaps remain on winter wheat (no DON stamp on the whole-field harvest path, no crop-bound spray-window alert, hard-coded settlement loss band that disagrees with the advisory band) and on record-keeping/invariants (no dedicated regression test, no bounds invariant for the persisted pressure fields).
- **Economic result:** not runtime-probed. No fixed-seed 365-day season was executed, so per-entity profitability is **not verified**; the 2,400¢/acre charge is traced in source only.

## Persona / run configuration (declared, not executed)

| Field | Value |
|---|---|
| Seed | `scenario-fusarium-01` (fixed, chosen for this audit; no run performed) |
| Ruleset | `realism_v1` (default in `runner/run-provenance.ts` and `run-config.ts`) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` with two crop fields: `winter_wheat` and `barley`, plus a `fungicide-generic` lot, a sprayer and an operator |
| Horizon | 365 days × 2 seasons (730 days) to exercise resistance carryover |
| Runtime probe | **not run** (not authorized for this pass) |

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | traced against current `src/` in this pass |
| `committed-artifact` | not relied on for current status |
| `runtime-probed` | **none** — no dispatcher/session run |
| `historical` | prior audit notes only, never used to establish current status |

## Report contents

- [verification.md](verification.md) — symbol/file/anchor verification matrix
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stages.md](stages.md) — stage index
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md)
- [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md)
- [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md)
- [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md)
- [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md)

## Method

1. Read `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/compliance-trade.md`, `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md` and `CHANGELOG.md`.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` / `validateToolArgs` → `invokeTool` → handler → engine mutation → tick/Night → observation → ledger/scoring → invariants.
3. Searched all `src/` callers of every named helper to separate live settlement from advisory-only helpers.
4. No source, test, catalog, config or `lat.md/` file was modified.
