# FarmBench individual-entity audit — `crop protection SKUs`

**Target.** The five catalog crop-protection SKUs in `crop_protection.json` (herbicide-broadleaf, herbicide-grass, insecticide-generic, fungicide-generic, fungicide-blight). Scope excludes crops/weather/labour except where a spray directly depends on them.

**Bottom line.** The spray loop is source-wired end to end: catalog identity → `order_input` → delivered inventory → `spray_field`/`createSprayWorkOrder` with label/PHI/REI/buffer blocks → completion via `applySprayWorkOrder` debiting inventory, posting ledger and advancing resistance → harvest PHI grade check → observation → NAV/invariants. The prompt-cited `applySpray` is absent (real symbols are `applySprayWorkOrder`/`applySprayLabelChecks`), and under-dose/tank-mix resistance increments are hard-coded off in the standard path. No runtime probe; economics unverified.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Core loop source-complete; an absent cited symbol and a disabled resistance branch are material findings.
- **Technical support: source-supported end to end.** Sprays debit inventory, mutate field/crop state, enforce label setback/PHI/REI, and advance resistance (same-mode streak).
- **Economic results: not verifiable (source-only).** No SKU-specific counterfactual; prices provisional per-litre.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | five catalog SKUs |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | catalog price, L units, one debit, lead time |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | label blocks + real inventory/crop mutation |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | PHI/REI/buffer + resistance divergence |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | efficacy/pest/residue → yield/grade |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | scout/spray-stop/withdrawal reads |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | NAV/invariants; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
