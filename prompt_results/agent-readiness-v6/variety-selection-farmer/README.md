# Variety-selection farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Ranking, ordering, planting, stewardship and soil-grading seams are live, but the ranking tool consumes only crop/GDD/frost — the field-and-destination 'fit' join is entirely agent-side with no persisted decision. Planting still requires both machine_id and operator with no auto-bind fallback, and seed-unit validation occurs at completion rather than at order time.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/56-variety-selection-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening fields, crops/inputs/observe/specialty-contract domains active; horizon: 365 days / four phases; variety availability is catalog-scoped across the year boundary.

## Method and evidence labels

Source-first over every prompt section 4 symbol, then focused lat.md/README/CHANGELOG. Prior folder text used only as a lead. No bun test, check chain, dispatcher probe or live model (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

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

1. VS-01 — [Medium] get_variety_ranking cannot consume field stress or market destination
2. VS-02 — [Medium] Planting activation requires both machine_id and operator with no auto-bind fallback
3. VS-03 — [Low] Seed units vs inventory units normalized only at completion

## Now-fixed since the prior v6 audit (source-verified)


See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
