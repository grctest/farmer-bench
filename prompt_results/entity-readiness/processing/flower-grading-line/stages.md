# Stages index

Audit of `prompts/plan-prompt/processing-07-flower-grading-line.md`, re-derived from
current source on 2026-12-29. Runtime not re-probed.

| # | Stage | Outcome | Anchor finding(s) |
|---|---|---|---|
| 1 | [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) | not functional — no `flower_grading_line` | FG-01 (Critical) |
| 2 | [Intake and capacity](stage-02-intake-capacity.md) | partially functional | FG-02, FG-09 |
| 3 | [Grading into florist a/b/c/cull](stage-03-grading-florist-grades.md) | partially functional | FG-02 |
| 4 | [Cooling and packing](stage-04-cooling-packing.md) | partially functional | FG-04, FG-07 |
| 5 | [Bouquet value-added option](stage-05-bouquet-option.md) | functional in source | FG-05 |
| 6 | [Caller-proof pricing](stage-06-caller-proof-pricing.md) | fully functional (source) | — |
| 7 | [Nightly decay and shelf life](stage-07-nightly-decay.md) | partially functional | FG-04 |
| 8 | [Labour, energy and packaging costs](stage-08-costs.md) | fully functional (source) | FG-03, FG-07 |
| 9 | [Observation and enabling tool](stage-09-observation-enabling.md) | partially functional | FG-05, FG-08 |
| 10 | [NAV and resale](stage-10-nav-resale.md) | fully functional (source) | — |
| 11 | [Failure modes and recovery](stage-11-failure-recovery.md) | partially functional | FG-02, FG-06 |
| 12 | [Profit, invariants and repeatability](stage-12-profit-repeatability.md) | economically not viable; technically repeatable in source | FG-03 |

Evidence classes: all `source-verified` / `source-derived arithmetic` / `committed-artifact`;
no `runtime-probed` claim. See [verification.md](verification.md).

