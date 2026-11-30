# Crew-development farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Specialty, certification, spend authority, standing rosters and rolling scores are live with Night callers. setSpendLimit accepts any finite non-negative limit with no authority check; specialty floors can be met by skill alone; hire-market read and hire share no quote id.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/55-crew-development-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening farm with hired-worker prerequisite for delegation, labour/workforce domains active; horizon: 365 days / four phases. advanceWorkerPerformanceNight, rollWorkerReliabilityNight and advanceDelegationNight run owner-only Night passes.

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
| 2 Specialties | Partially functional | [stage-2-specialties.md](stage-2-specialties.md) |
| 3 Certification and training | Partially functional | [stage-3-certification-and-training.md](stage-3-certification-and-training.md) |
| 4 Spend authority | Partially functional | [stage-4-spend-authority.md](stage-4-spend-authority.md) |
| 5 Rosters | Fully functional | [stage-5-rosters.md](stage-5-rosters.md) |
| 6 Scores | Partially functional | [stage-6-scores.md](stage-6-scores.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CW-01 — [Medium] setSpendLimit accepts any finite non-negative limit with no bound or owner check
2. CW-02 — [Medium] Specialty floors can be met by training alone with no certificate
3. CW-04 — [Low] Hire-market read and hire action share no quote id

## Now-fixed since the prior v6 audit (source-verified)

- CW-03 (Low) — duty completions deduplicated

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: CW-03 — duplicate duty completions. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
