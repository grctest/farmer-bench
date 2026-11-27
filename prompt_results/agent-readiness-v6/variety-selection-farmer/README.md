# Variety-selection farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Variety ranking, ordering, refuge/stewardship gates and variety-mutated planting are live and wired through work orders. The ranking tool is deliberately field-agnostic, so the "fit" strategy must combine reads manually; no season was run and no profitability band exists.

- **Technical support:** Partial-to-strong. rankVarieties, catalog variety helpers, order_input refuge/deposit checks, planting work-order binding and crop-completion variety effects all have live callers; soil-class ceiling and pH sufficiency are separate channels.
- **Economic viability:** Not demonstrated. Seed premium, deposit/refund, establishment and class/stone/compaction effects are modeled but no fixed-seed profitability result was probed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/56-variety-selection-farmer.md` §3 stages 1–7: orientation, ranking, ordering, planting, stewardship, soil interaction, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config fields/catalog varieties, no pending inputs, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 2 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Ranking | Partially functional | [stage-2-ranking.md](stage-2-ranking.md) |
| 3 Ordering | Partially functional | [stage-3-ordering.md](stage-3-ordering.md) |
| 4 Planting | Partially functional | [stage-4-planting.md](stage-4-planting.md) |
| 5 Stewardship | Partially functional | [stage-5-stewardship.md](stage-5-stewardship.md) |
| 6 Soil interaction | Partially functional | [stage-6-soil-interaction.md](stage-6-soil-interaction.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. VS-01 — get_variety_ranking cannot consume field stress or market destination
2. VS-02 — Activation requires both machine_id and operator with no auto-bind fallback for planting
3. VS-03 — Order seed units vs inventory units relies on catalog rate normalization at completion only
4. VS-04 — Stewardship audit fine uses a caller-independent saved-trait flag but no evidence of planted refuge

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
