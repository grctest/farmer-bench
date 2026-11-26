# FarmBench individual-entity audit — `fertilizer-n` (Nitrogen fertilizer)

**Target.** One catalog input: `fertilizer-n` (Nitrogen, 55¢/lb, `price_index: fertilizer`, `supplier_id: coop_standard`, provenance "13 §3 additional operational anchors"/low). Scope excludes crop/soil/weather/labour except where an N application directly depends on them.

**Bottom line.** The N loop is source-wired end to end: catalog identity → `order_input`/`placeInputOrder` → delivered inventory → `fertilise_field`/`createFertilizerWorkOrder` → work-order completion → `fertilizerNutrientApplication` → `applyNutrients` → persisted soil N and nitrate → nutrient-quality/yield settlement → ledger/NAV/invariants. Rate is caller-supplied but bounded by inventory and gated by stage/timing rules. No runtime probe was run; economics are not verifiable from source alone.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame, not a runtime result). Ruleset `standard`; realism_v1 seams called out where relevant. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; second-season persistence assessed analytically only.
- Source-first: all findings re-derived from current `src/` before consulting prior audits. Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider was run.
- Trace chain in every stage: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Every stage gate is source-passing for the standard ruleset; runtime success and entity profitability are not claimed.
- **Technical support: source-supported end to end.** Application mutates real soil/seed/crop state, not just a notice (soil N/nitrate pools, pH drift, nutrient-quality factor). Gaps are observation/alert coverage and an advisory-only small-grain rate band.
- **Economic results: not verifiable (source-only).** No `fertilizer-n`-specific counterfactual in `docs/reference/scripted-year-baseline.json`; generic reference profitability does not establish N profitability.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | catalog-backed, validated price/units |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | state-derived price, integer qty, one debit, next-morning delivery |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | real soil N + nitrate mutation via uptake curve |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | split/leach/burn/cutoff penalties live |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | nutrient quality → yield/grade from persisted soil |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tools live; no dedicated N alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes, retry paths |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | NAV/invariants source-passing; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes, execution limits and non-claims.
