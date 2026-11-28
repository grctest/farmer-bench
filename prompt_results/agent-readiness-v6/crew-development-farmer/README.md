# Crew-development farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Specialty, certification, spend authority, standing rosters and rolling scores all have live mutation and Night callers, and duty completions are now deduplicated. Residual gaps are an unbounded setSpendLimit, specialty assignment by skill alone with no certificate requirement, and no quote-id binding between hire market read and hire.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/55-crew-development-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening with employed crew, workforce/labor/delegation/scheduler domains active; horizon: 365 days / four phases; performance/reliability/delegation Night passes run owner-only.

## Method and evidence labels

Source-first over all named symbols in prompt section 4, then focused lat.md/README/CHANGELOG. Prior folder text used only as a lead. No bun test, check chain, dispatcher probe or live model (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Specialties | Partially functional | [stage-2-specialties.md](stage-2-specialties.md) |
| 3 Certification and training | Partially functional | [stage-3-certification-and-training.md](stage-3-certification-and-training.md) |
| 4 Spend authority | Partially functional | [stage-4-spend-authority.md](stage-4-spend-authority.md) |
| 5 Rosters | Partially functional | [stage-5-rosters.md](stage-5-rosters.md) |
| 6 Scores | Partially functional | [stage-6-scores.md](stage-6-scores.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. CW-01 — [Medium] setSpendLimit accepts any finite non-negative limit with no bound or owner check
2. CW-02 — [Medium] Specialty floors can be met by training alone with no certificate
3. CW-04 — [Low] Hire-market read and hire action share no quote id

## Now-fixed since the prior v6 audit (source-verified)

- CW-03 (duty completion dedup)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
