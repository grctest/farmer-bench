# Crew-development farmer - readiness audit

Persona: a people builder whose edge is a skilled, reliable crew - production specialties, certifications and training, delegated spend caps, and standing duty rosters.
Prompt: `prompts/scenario-prompts/55-crew-development-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset).
- Opening: canonical `standard` opening; labor domain active once a hand is employed.
- Horizon: 365 days / 1,460 ticks.
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The worker record is real and wired: specialties gate care tasks and scheduler qualification, certification is a paid seeded exam with cooldowns and real credentials, spend limits gate delegation and activation, standing duties materialize at Night with seeded attendance and payroll hours, and rolling performance/reliability/review discipline are separate persisted scores with Night consumers. The remaining defects are in enforcement and recovery edges: a machine specialist can bind harvest work with no named safety certificate, a manual duty round has no interval guard and can double-pay, and hire-to-role can charge a hire then fail the specialty with no rollback.
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Specialties | [stage-2-specialties.md](stage-2-specialties.md) | Partially functional - no certificate for machine ops |
| 3 Certification and training | [stage-3-certification-training.md](stage-3-certification-training.md) | Functional with a hire-rollback edge |
| 4 Spend authority | [stage-4-spend-authority.md](stage-4-spend-authority.md) | Functional; recovery tool unnamed |
| 5 Rosters | [stage-5-rosters.md](stage-5-rosters.md) | Partially functional - manual round double-pays |
| 6 Scores | [stage-6-scores.md](stage-6-scores.md) | Functional (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 0, Medium 3, Low 5**.
Method: [verification.md](verification.md).
