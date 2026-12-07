# One-run leaderboard farmer — audit index

Publication-gate audit: can a single run with all-null fairness knobs and
missing verifiers publish a rank? Fixed setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days. Runtime is
**not re-probed**.

## Overall verdict

**Fully functional** on the production publication path
(`evaluatePublicationGate`). A one-run board fails V10, null knobs fail V1,
and missing verifiers fail V1. One Medium defense-in-depth gap remains in the
lower-level `validityReleaseReport` API, which does not itself require V10.

## Technical vs economic result

- **Technical:** source-verified against `validity/gates.ts`,
  `validity/publish-gate.ts`, `validity/evidence.ts`, `runner/rankability.ts`,
  `validity/capabilities.ts`.
- **Economic:** not applicable; no NAV claim.

## Stages

| Stage | File | Verdict |
|---|---|---|
| Gate set evaluation | [stage-gate-set.md](stage-gate-set.md) | Fully functional |
| Small-sample floor (V10) | [stage-small-sample.md](stage-small-sample.md) | Fully functional on CLI path; Medium gap in raw API |
| Null fairness knobs (V1) | [stage-null-knobs.md](stage-null-knobs.md) | Fully functional |
| Verifiers and capabilities | [stage-verifiers.md](stage-verifiers.md) | Fully functional |
| One-run publication decision | [stage-one-run.md](stage-one-run.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 0 High,
1 Medium, 2 Low.

## Evidence

See [verification.md](verification.md).
