# Postharvest lines — FarmBench entity readiness audit

Audit target: the `wash_pack` / `hydro_cooler` / `forced_air_cooler` / `grader_sizer` post-harvest line (`Postharvest`). Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/processing-06-postharvest-lines.md`.

## Overall verdict

**Partially functional**

The core build → process → grade → shelf-life → sell → disposal loop is exposed, reachable, executed, persisted and settled. The gate is enforced at every outlet and engine settlement path. Two High-severity defects remain: the supported decommission → rebuild path collides with the retained NAV structure id (invariant rejection), and the four advertised lines are economically loss-making on every published field/produce crop. Price authority differs between `sell_direct` (register-floor) and `sell_spot`/`settle_elevator` (market quote with book value as a ceiling).

- **Technical support:** partially functional. Core loop present; rebuild/recovery path broken; code taxonomy and observation/condition parity have drift.
- **Economic result:** negative for the four audited lines on every published field/produce crop from source unit arithmetic; only ornamental flower lots yield a positive margin, and the dedicated `flower_grading` line is itself loss-making. No fixed-seed run was executed in this pass.
- **Runtime evidence:** none. Source-verified only; no dispatcher probe was authorised.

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

