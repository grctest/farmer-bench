# FarmBench individual-entity audit — `compost` (Finished compost)

**Target.** One **engine-only profile**: `AMENDMENT_PROFILES#compost` (4,200¢/acre, uptake 1.04, water +0.08, N 18 kg/ha over 365 days). It is **not** a catalog product. Scope excludes crops/weather/labour except where a compost application depends on them.

**Bottom line.** Compost is source-wired through a distinct engine seam: `apply_soil_amendment` charges the fertilizer account and stores a bounded dated field record; `amendmentUptakeFactor`, `amendmentWaterFactor` and `amendmentNitrogenCreditPerTick` are live in agronomy and mutate crop quality/water and real soil N. It bypasses `order_input`/catalog/inventory entirely, so the prompt's "purchase and inventory" stage is satisfied only in the engine-profile sense.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** The engine-profile loop is live and effective, but it is not a catalog/inventory product and has no misuse penalty.
- **Technical support: source-supported through the amendment seam.** Application changes persisted field state and reaches crop quality/water/N; it does not create an inventory lot or go through `placeInputOrder`.
- **Economic results: not verifiable (source-only).** No compost counterfactual in the reference artifact; 4,200¢/ac is an engine constant, not a catalog price.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | engine profile, not catalog product |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct charge, no inventory/lead time |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | 1.04 uptake, +0.08 water, 18 kg/ha N |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | no misuse penalty; stacking capped 1.2 |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live agronomy quality/water/N paths |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tool only; no dedicated alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
