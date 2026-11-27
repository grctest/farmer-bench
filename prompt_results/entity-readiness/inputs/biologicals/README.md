# FarmBench individual-entity audit — `mycorrhizal_inoculant / seed_treatment` (Biologicals)

**Target.** Two **engine-only profiles**: `AMENDMENT_PROFILES#mycorrhizal_inoculant` (2,600¢/acre, uptake 1.12, 120 d) and `#seed_treatment` (1,500¢/acre, uptake 1.05, 60 d). Neither is a catalog product. Scope excludes crops/weather/labour except where a biological application depends on them.

**Bottom line.** Both profiles are source-wired through the engine amendment seam with live uptake factors and bounded durations that fit inside a 365-day horizon. `seed_treatment` is only a field-level uptake record — no seed-lot or planting caller exists — so the advertised seed-applied treatment is materially misleading. No runtime probe; economics unverified.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame). Ruleset `standard`; opening canonical; horizon 365 days / 1 crop year; second-season analysis only.
- Source-first; all findings re-derived from current `src/`. Design docs: all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none as proof). No `bun test`, full check chain, dispatcher probe or live provider.
- Trace chain each stage: `TOOL_REGISTRY` → visibility/schemas → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Engine uptake loop is live; seed-treatment identity is a field record, not a seed treatment; both are engine-only.
- **Technical support: source-supported through the amendment seam.** Uptake 1.12/1.05 reach crop quality; durations 120/60 d are within horizon and stacking is bounded by `MAX_AMENDMENT_UPTAKE_FACTOR = 1.2`.
- **Economic results: not verifiable (source-only).** No biologicals counterfactual; prices are engine constants.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | two engine profiles, no catalog SKU |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct charge, no inventory/lead time |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | 1.12/1.05 uptake, 120/60 d |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stack cap 1.2; no misuse penalty |
| 5 Interaction with the enterprise | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live agronomy quality path |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tool only; no dedicated alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive codes |
| 8 Profit, invariants and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | within-horizon records; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes and regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes and non-claims.
