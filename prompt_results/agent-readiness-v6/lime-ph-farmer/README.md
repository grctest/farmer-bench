# Lime-and-pH farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Soil testing, lime recommendation, ordered/queued lime application, pH sufficiency and class-ceiling separation are live; the staleness cycle is now reachable. Residual gaps are lime VRA redirection, pH inputs not bound to a completed test, and an unwired applyVariableRateToField helper.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/58-lime-ph-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening fields, soil/observability/variable-rate/inputs/work-order domains active; horizon: 365 days / four phases. a within-horizon 274-day staleness window makes reapplication reachable; the three-season rule is disclosed as PAYBACK_BEYOND_HORIZON.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Testing | Fully functional | [stage-2-testing.md](stage-2-testing.md) |
| 3 Recommendation | Partially functional | [stage-3-recommendation.md](stage-3-recommendation.md) |
| 4 Application | Partially functional | [stage-4-application.md](stage-4-application.md) |
| 5 Sufficiency | Fully functional | [stage-5-sufficiency.md](stage-5-sufficiency.md) |
| 6 Cost control | Not verifiable | [stage-6-cost-control.md](stage-6-cost-control.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. LP-02 — [Medium] variable_rate_apply rejects lime while recommendations emit per-zone lime
2. LP-03 — [Medium] Caller-authored target/buffer pH and rates are not bound to a completed soil test
3. LP-04 — [Low] applyVariableRateToField has no live public caller

## Now-fixed since the prior v6 audit (source-verified)

- LP-01 (High) — staleness cycle reachable inside the horizon

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: LP-01 — three-season lime payback beyond horizon (High). No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
