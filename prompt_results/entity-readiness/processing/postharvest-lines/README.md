# Postharvest lines — FarmBench entity readiness audit

Audit target: the `wash_pack` / `hydro_cooler` / `forced_air_cooler` / `grader_sizer` post-harvest line (`Postharvest`). Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/processing-06-postharvest-lines.md`.

## Overall verdict

**Fully functional (source-verified). All original findings F-01–F-11 are implemented and covered by regression tests.**

The core build → process → grade → shelf-life → sell → disposal loop is exposed, reachable, executed, persisted and settled, the gate is enforced at every outlet and engine settlement path, the release → rebuild path allocates a fresh id, graded-lot price authority is uniform across `sell_direct`, `sell_spot` and `settle_elevator`, the four audited lines have distinct line-kind scope and a positive sunflower margin, and the observation/status/alert readouts use the same condition-aware capacity and expiry authorities as the engine. Targeted source-level and engine tests were run for each finding (see [verification.md](verification.md)); no fixed-seed dispatcher run was executed.

### Original audit verdict (pre-implementation, preserved for history)

**Partially functional**

The core build → process → grade → shelf-life → sell → disposal loop is exposed, reachable, executed, persisted and settled. The gate is enforced at every outlet and engine settlement path. Two High-severity defects remained: the supported decommission → rebuild path collided with the retained NAV structure id (invariant rejection), and the four advertised lines were economically loss-making on every published field/produce crop. Price authority differed between `sell_direct` (register-floor) and `sell_spot`/`settle_elevator` (market quote with book value as a ceiling).

- **Technical support:** partially functional. Core loop present; rebuild/recovery path broken; code taxonomy and observation/condition parity have drift.
- **Economic result:** negative for the four audited lines on every published field/produce crop from source unit arithmetic; only ornamental flower lots yield a positive margin, and the dedicated `flower_grading` line is itself loss-making. No fixed-seed run was executed in this pass.
- **Runtime evidence:** none. Source-verified only; no dispatcher probe was authorised.

### Implementation result (post-remediation)

- **Technical support:** fully functional on the audited surface. Every finding F-01–F-11 is implemented and verified (see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result:** the four audited lines (`wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`) clear labour, energy and trim on a published high-value crop (sunflower at 55.12 c/kg); cheap crops such as pumpkin (8.82 c/kg) remain non-positive by design, and the profit-opportunity copy makes no profitability claim. `flower_grading` remains positive per bunch.
- **Runtime evidence:** targeted engine/unit regressions (11 new cases plus the existing processing-line suites) pass; the fixed-seed 730-day dispatcher probe remains unrun (not authorised in this pass).

## Fixed probe configuration (recorded, not executed)

- Seed: `postharvest-audit-06`
- Ruleset: `realism_v1`
- Opening scenario: `farm-year-1y` (`scenario-farm-year`, standard difficulty, opening cash 10,000,000c)
- Horizon: 730 days (two 365-day seasons)
- Status: **not run** — no runtime-probed claims are made.

## Evidence classes used

| Class | Use |
|---|---|
| `source-verified` | Every claim in this report. Current source was read directly. |
| `committed-artifact` | None relied on. |
| `runtime-probed` | None. |
| `historical` | The superseded shallow report and the prompt's remediation notes; not used to establish current status. |

## Report contents

- [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md)
- [stage-02-build-and-capital.md](stage-02-build-and-capital.md)
- [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md)
- [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md)
- [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md)
- [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md)
- [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md)
- [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md)
- [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope

Single entity: the four audited post-harvest line kinds and their `-GRADED` lots. `MAX_POSTHARVEST_LINES = 8` and `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` are the published bounds. Crop, labour, buyer and storage systems are covered only where a processing action directly consumes them.

