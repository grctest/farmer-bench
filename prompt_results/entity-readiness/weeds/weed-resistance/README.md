# FarmBench individual-entity audit — `weed-resistance`

**Target.** One entity: the `weed-tool ladder and resistance` (weeder/hoe/herbicide ladder and same-mode resistance). Scope excludes crops, sprayers and weather except where a weed action directly depends on them.

**Bottom line.** Same-mode resistance is live and consequential: completed spray work orders compound per mode, the streak trips at 2, mechanical weed passes grant relief, and a 0.9 gate refuses another spray. But the advertised +0.05 tank-mix increment has no live caller, under-dose resistance is confined to `realism_v1` zones, the published multi-season projection is advisory-only, and the chemical ladder tier is never charged by a weed work order.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame only, not a runtime result). Ruleset `standard`; `realism_v1` seams labelled separately. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; second season assessed analytically.
- Source-first: all findings re-derived from current `src/farmbench` by direct grep/read. Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior packs consulted for document structure only).
- No `bun test`, full check chain, dispatcher probe or live provider was run. No runtime success is claimed.

## Verdicts

- **Overall: Partially functional.** The live ladder and streak gate work; three advertised resistance mechanics are dead or ruleset-limited.
- **Technical support: partial.** `resistanceFactorAfterSpray` is live in both standard and `realism_v1` paths, but `tankMixConflict:true` is never supplied and `projectResistanceTrajectory` has zero callers.
- **Economic results: not verifiable (source-only).** No resistance-specific counterfactual in the committed reference artifact.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and state | [stage-01-identity-state.md](stage-01-identity-state.md) | resistance derived from work orders, disclosed by `scout_field` |
| 2 Dynamics and live callers | [stage-02-dynamics-live-callers.md](stage-02-dynamics-live-callers.md) | streak live; +0.05 tank-mix dead; +0.15 under-dose zone-only |
| 3 Advisory separation | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | `projectResistanceTrajectory` has zero production callers |
| 4 Control decision and economics | [stage-04-control-economics.md](stage-04-control-economics.md) | ladder decision live; herbicide tier unreachable; charge divergence |
| 5 Cross-season persistence | [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | work orders and streak persist across year boundaries |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | `scout_field` and spray gate disclose resistance; no daily alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | `RESISTANCE_LIMIT` specific; scout gate bypassable |
| 8 Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | efficacy/settlement live; no invariant or NAV bucket |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes, execution limits and non-claims.
