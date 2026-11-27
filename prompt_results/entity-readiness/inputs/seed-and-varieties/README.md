# FarmBench individual-entity audit — `seed-* / variety ids` (Seed and varieties)

**Target.** Fifteen catalog `seed-*` SKUs and nine catalog/engine variety ids. Scope excludes crops/soil/weather/labour except where seed or variety choice directly depends on them.

**Bottom line.** Seed and variety selection is source-wired end to end: catalog identity → `order_input` with variety premium and named seed lot → delivered inventory → `plant_field`/`createPlantWorkOrder` using `seedRateSeedsPerAcre` and `rankVarietiesCanonical` → settlement reading `seedPopulationForCrop` and `resolveVarietyTraits` → ledger/NAV/invariants. The prompt-cited `rankVarieties` is advisory-only, and `realism/seed_skus.json` is a stub.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Core loop source-complete; SKU realism stub and advisory-only ranker are material gaps.
- **Technical support: source-supported end to end.** Population and variety traits reach persisted stand state and yield/quality; planting gates consume seed inventory truth.
- **Economic results: not verifiable (source-only).** No seed/variety counterfactual; seed prices are provisional per-seed floors.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | 15 SKUs + 9 varieties; realism SKU stub |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | catalog premium price, named seed lot, one debit |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | population + variety traits set crop |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | germination/stand/refuge/seed-quality gates |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | traits → yield/quality/water/pest |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | shortage/availability alerts live |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | inventory/stand persistence; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
