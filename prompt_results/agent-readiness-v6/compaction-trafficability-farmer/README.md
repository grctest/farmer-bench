# Compaction and trafficability farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Trafficability reads and the priced trafficOverride path are live; drainage, tillage, compaction state increments and work windows have Night callers. The traffic gate is not uniform across every operation, the override carries no state-based severity bound, and work-window enable has no public disable/reset.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/59-compaction-trafficability-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening fields, field-work/scheduler/infrastructure/water-ops/work-windows domains active; horizon: 365 days / four phases; work-window and drainage Night passes run owner-only.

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
| 2 Wait-or-go | Partially functional | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) |
| 3 Drainage assist | Partially functional | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) |
| 4 Tillage interaction | Partially functional | [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) |
| 5 Compaction pricing | Partially functional | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) |
| 6 Windows | Partially functional | [stage-6-windows.md](stage-6-windows.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CT-01 — [Medium] Trafficability gate is not uniform across field operations
2. CT-02 — [Medium] trafficOverride is caller-supplied with no state-based severity bound
3. CT-04 — [Low] Work-window enable is terminal with no public reset

## Now-fixed since the prior v6 audit (source-verified)

- CT-03 (tile-blowout notice)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
