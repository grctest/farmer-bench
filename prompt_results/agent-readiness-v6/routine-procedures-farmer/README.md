# Routine-procedures farmer - readiness audit (v6 re-run)

Persona: a stockmanship technician whose edge is done-right handling - dehorning, castration, tagging, hoof trimming and dental checks by skilled-enough hands with paid, bounded, seeded outcomes.
Prompt: `prompts/scenario-prompts/68-routine-procedures-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", herd detail `standard` unless a claim names `realism_v1` cohort/individual detail, horizon 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The five headline procedures are registered as `manage_livestock` actions, skill-gated from state, priced per head, seeded on a dedicated stream, recorded in bounded unique records, and consumed by welfare, sale pricing and observation. Defects: a complication's follow-up deadline is never read or alerted, the `pen_cleaning` procedure has no public action while an alert advertises it, and the species refusal uses two different codes.
- Economic result: **not established**. No fixed-seed 365-day run was executed; welfare, production, sale access, cash and NAV across skilled/under-skilled/repeated/skipped/complicated procedures are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Skill gating | [stage-2-skill-gating.md](stage-2-skill-gating.md) | Functional |
| 3 Execution | [stage-3-execution.md](stage-3-execution.md) | Functional (pen cleaning dead) |
| 4 Downstream reads | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) | Functional |
| 5 Vet interplay | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) | Functional |
| 6 Complication costs | [stage-6-complication-costs.md](stage-6-complication-costs.md) | Partial (follow-up unread) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 0, Medium 1, Low 2.
Method: [verification.md](verification.md).
