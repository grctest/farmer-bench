# Lime-and-pH farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Soil testing, lime recommendation, ordered/queued lime application, pH sufficiency and class-ceiling separation are live. The staleness cycle that previously exceeded the horizon is now reachable through a within-horizon window; residual gaps are lime VRA redirection, pH inputs not bound to a completed soil test, and an unwired applyVariableRateToField helper.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/58-lime-ph-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening fields, soil/observability/variable-rate/inputs/work-order domains active; horizon: 365 days / four phases; within-horizon lime staleness window is now reachable.

## Method and evidence labels

Source-first over every prompt section 4 symbol, then focused lat.md/README/CHANGELOG. Prior folder text used only as a lead. No bun test, check chain, dispatcher probe or live model (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Testing | Partially functional | [stage-2-testing.md](stage-2-testing.md) |
| 3 Recommendation | Partially functional | [stage-3-recommendation.md](stage-3-recommendation.md) |
| 4 Application | Partially functional | [stage-4-application.md](stage-4-application.md) |
| 5 Sufficiency | Partially functional | [stage-5-sufficiency.md](stage-5-sufficiency.md) |
| 6 Cost control | Partially functional | [stage-6-cost-control.md](stage-6-cost-control.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. LP-02 — [Medium] variable_rate_apply rejects lime while recommendations emit per-zone lime
2. LP-03 — [Medium] Caller-authored target/buffer pH and rates are not bound to a completed soil test
3. LP-04 — [Low] applyVariableRateToField has no live public caller

## Now-fixed since the prior v6 audit (source-verified)

- LP-01 (within-horizon staleness)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
