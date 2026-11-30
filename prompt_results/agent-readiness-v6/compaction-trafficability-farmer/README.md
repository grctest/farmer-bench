# Compaction and trafficability farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Trafficability reads, drainage, tillage, compaction increments and work windows have Night callers. The gate is not uniform across every field operation, trafficOverride carries no state-based severity bound, and work-window enable has no public disable/reset.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/59-compaction-trafficability-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening fields, field-work/scheduler/infrastructure/water-operations/work-windows domains active; horizon: 365 days / four phases. work-window and drainage/tile Night passes run owner-only; a blowout emits a dated notice.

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
| 2 Wait-or-go | Partially functional | [stage-2-wait-or-go.md](stage-2-wait-or-go.md) |
| 3 Drainage assist | Fully functional | [stage-3-drainage-assist.md](stage-3-drainage-assist.md) |
| 4 Tillage interaction | Fully functional | [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) |
| 5 Compaction pricing | Fully functional | [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) |
| 6 Windows | Partially functional | [stage-6-windows.md](stage-6-windows.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CT-01 — [Medium] Trafficability gate is not uniform across field operations
2. CT-02 — [Medium] trafficOverride is caller-supplied with no state-based severity bound
3. CT-04 — [Low] Work-window enable is terminal with no public reset

## Now-fixed since the prior v6 audit (source-verified)

- CT-03 (Low) — blowout now produces a dated notice

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: CT-03 — tile blowout unwired. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
