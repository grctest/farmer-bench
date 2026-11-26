# FarmBench individual-entity audit — `lime` (Agricultural lime)

**Target.** One catalog soil amendment: `lime` (3,500¢/t, `price_index: null`, `supplier_id: coop_standard`, provenance "13 §3 additional operational anchors"/low). It is the **only** product in `soil_amendment.json`. Scope excludes crops/weather/labour except where a lime application depends on them.

**Bottom line.** The lime loop is source-wired end to end: catalog identity → `order_input` → delivered inventory → `apply_lime`/`createLimeWorkOrder` → completion → `applyLime` (pH toward 6.8) → `phQualityFactor` → quality/settlement → ledger/NAV/invariants, with a live incorporation lifecycle and staleness alert. The advertised "full credit" after incorporation is only ~50% of a full application in source. No runtime probe; economics unverified.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Stages source-passing; runtime and profitability not claimed; one material pH-credit discrepancy.
- **Technical support: source-supported end to end.** Lime mutates persisted soil pH and feeds `phQualityFactor`; over-application and staleness are priced/disclosed.
- **Economic results: not verifiable (source-only).** No lime-specific counterfactual; three-season staleness cannot mature within a 365-day horizon (`limeStaleStatus` discloses this).

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | only catalog soil amendment |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | t-unit inventory, one debit, delivery lead |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | real pH mutation + incorporation lifecycle |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | pH quality band + staleness/over-limit |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | `phQualityFactor` → quality/yield |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | live `limeStaleStatus` alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year state, invariants; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
