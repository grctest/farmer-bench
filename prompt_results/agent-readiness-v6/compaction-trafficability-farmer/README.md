# Compaction-and-trafficability farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Trafficability gating, tile drainage, tillage policy and work windows are live with Night callers and scheduler enforcement. The wait-or-go decision is only partly unified: different operations use different gates, and compactionUplift is a state increment rather than a price.

- **Technical support:** Partial-to-strong. isTrafficable/soilTrafficabilityReason, tile-drainage helpers, tillage-policy, work-window Night and scheduler override paths all have live callers; observation and scheduler share the trafficability authority in the main crop paths.
- **Economic viability:** Not demonstrated. Waiting, drainage capital/repair, tillage fuel/wear, compaction drag and yield effects are modeled, but no fixed-seed profitability result was probed.

## Scope

`prompts/scenario-prompts/59-compaction-trafficability-farmer.md` §3 stages 1–7: orientation, wait-or-go, drainage assist, tillage interaction, compaction pricing, windows, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config fields with soil/water state, no tiles, 365-day season horizon.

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
| 2 Wait-or-go | Partially functional | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) |
| 3 Drainage assist | Partially functional | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) |
| 4 Tillage interaction | Partially functional | [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) |
| 5 Compaction pricing | Partially functional | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) |
| 6 Windows | Partially functional | [stage-6-windows.md](stage-6-windows.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CT-01 — Trafficability gate is not uniform across all field operations
2. CT-02 — trafficOverride is caller-supplied and not bounded by an economic or risk check
3. CT-03 — Tile blowout probability is seeded but repair is a separate tool with no overdue notice
4. CT-04 — Work-window enable state is cached by default with no explicit public reset

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
