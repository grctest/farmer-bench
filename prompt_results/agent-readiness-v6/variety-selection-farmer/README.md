# Variety-selection farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Ranking, ordering, planting and soil-grading seams are live, but get_variety_ranking consumes only crop/GDD/frost so the field-and-destination fit join is entirely agent-side; planting still requires both machine_id and operator; seed-unit and refuge evidence remain order-time/caller-authored rather than stand-derived.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/56-variety-selection-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening fields, crops/inputs/observe/specialty-contract domains active; horizon: 365 days / four phases. variety availability is catalog-scoped across the year boundary; next-morning input delivery posts on the delivery tick.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Ranking | Partially functional | [stage-2-ranking.md](stage-2-ranking.md) |
| 3 Ordering | Partially functional | [stage-3-ordering.md](stage-3-ordering.md) |
| 4 Planting | Partially functional | [stage-4-planting.md](stage-4-planting.md) |
| 5 Stewardship | Partially functional | [stage-5-stewardship.md](stage-5-stewardship.md) |
| 6 Soil interaction | Fully functional | [stage-6-soil-interaction.md](stage-6-soil-interaction.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. VS-01 — [Medium] get_variety_ranking cannot consume field stress or market destination
2. VS-02 — [Medium] Planting activation requires both machine_id and operator with no auto-bind fallback
3. VS-03 — [Low] Seed units vs inventory units normalized only at completion

## Now-fixed since the prior v6 audit (source-verified)

None recorded in the prior folder.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 2 open finding(s). No prior finding was resolved in this re-run. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
