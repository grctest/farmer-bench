# Lime-and-pH farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Soil testing, lime recommendation, priced/spreader-gated application and pH sufficiency are live through the field-work and work-order paths. variable_rate_apply explicitly redirects lime to apply_lime, and the three-season staleness window exceeds the 365-day horizon, so a full stale-lime cycle is not demonstrable in one season.

- **Technical support:** Partial-to-strong. applyLime/phQualityFactor/nutrientSufficiency feed agronomy, soil-test gating is live, lime work order debits inventory once; recommendation/variable-rate functions are advisory except apply_lime settlement.
- **Economic viability:** Not demonstrated. Test, lime purchase, spreader/operator and queued-order costs are modeled, but no fixed-seed profitability result was probed and caller-authored budget figures are assumptions.

## Scope

`prompts/scenario-prompts/58-lime-ph-farmer.md` §3 stages 1–7: orientation, testing, recommendation, application, sufficiency, cost control, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config fields with soil pH state, no lime order, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 1 | 2 | 1 |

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

1. LP-01 — Lime staleness window (3 seasons) exceeds the 365-day horizon, so the defining correction cycle cannot complete
2. LP-02 — variable_rate_apply rejects lime while recommendation tools still emit per-zone lime prescriptions
3. LP-03 — Caller-authored target/buffer pH and rates are accepted without cross-check to a completed soil test
4. LP-04 — applyVariableRateToField has no live public caller

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
