# FarmBench individual-entity audit — `fertilizer-p2o5 / fertilizer-k2o` (P₂O₅ and K₂O)

**Target.** Two catalog inputs: `fertilizer-p2o5` (60¢/lb P₂O₅) and `fertilizer-k2o` (55¢/lb K₂O), both `price_index: fertilizer`, `supplier_id: coop_standard`, provenance low-confidence. Scope excludes crop/soil/weather/labour except where a P/K application directly depends on them.

**Bottom line.** The P/K loop is source-wired end to end: catalog identity → `order_input`/`placeInputOrder` → delivered inventory → `fertilise_field`/`createFertilizerWorkOrder` → completion → `fertilizerNutrientApplication` (P₂O₅/K₂O → elemental P/K) → `applyNutrients` → persisted soil pools → nutrient-quality settlement → ledger/NAV/invariants. Runoff thresholds (P 12, K 90 kg/ha) and PK burn are live. No runtime probe; economics unverified.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; realism_v1 seams noted. Opening canonical; horizon 365 days / 1 crop year; second season analytically only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** All stage gates source-passing in the standard ruleset; runtime success and profitability not claimed.
- **Technical support: source-supported end to end.** Application mutates real soil P/K pools; burn/runoff/removal penalties are live. Rate is caller-supplied but bounded by inventory and validated.
- **Economic results: not verifiable (source-only).** No P/K-specific counterfactual in `docs/reference/scripted-year-baseline.json`.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | two catalog-backed nutrient-basis products |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | state-derived price, integer qty, one debit, delivery lead |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | P₂O₅/K₂O → elemental P/K → soil pools |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | runoff thresholds + PK burn live |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | sufficiency/burn → yield/grade |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tools live; no dedicated P/K alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | NAV/invariants source-passing; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
