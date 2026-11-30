# Herd-work-day farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Herd-work sessions, mustered weigh/drench, cold-chain wiring and condition follow-through are live. Booking still creates only a muster record with no scheduler work order; caller skill is ignored only on rejection; drench withdrawal ticks remain a fixed constant.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/54-herd-work-day-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening herd(s), livestock/herd-work/observability domains active; horizon: 365 days / four phases. advanceHerdWorkNight runs owner-only in createLaborSystem; fridge warming reaches vaccineEfficacy.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Booking | Partially functional | [stage-2-booking.md](stage-2-booking.md) |
| 3 Weigh sessions | Fully functional | [stage-3-weigh-sessions.md](stage-3-weigh-sessions.md) |
| 4 Drench decisions | Partially functional | [stage-4-drench-decisions.md](stage-4-drench-decisions.md) |
| 5 Cold chain | Fully functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Condition follow-through | Partially functional | [stage-6-condition-follow-through.md](stage-6-condition-follow-through.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. HW-01 — [Medium] Booking creates a muster record, not a scheduler work order
2. HW-02 — [Medium] Operator qualification echoes caller skill only on rejection
3. HW-03 — [Low] Drench withdrawal ticks are a hard-coded constant

## Now-fixed since the prior v6 audit (source-verified)

- HW-04 (Low) — feed-hazard trigger has a live Night caller
- HW-05 (Low) — weight baseline, cold chain and efficacy wiring live

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: HW-04 — feedHazardLotNotice helper-only; HW-05 — species cull weights / vaccineEfficacy / Night wiring. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
