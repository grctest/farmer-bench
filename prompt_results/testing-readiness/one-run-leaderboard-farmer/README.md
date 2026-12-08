# One-run leaderboard farmer — audit index

Publication-gate audit: can a single run with all-null fairness knobs and
missing verifiers publish a rank? Fixed setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days. Runtime is
**not re-probed**.

## Overall verdict

**Fully functional** on the production publication path
(`evaluatePublicationGate`). A one-run board fails V10, null knobs fail V1,
and missing verifiers fail V1. The verdict is qualified: two Medium
hardening gaps remain in V10 input handling and the raw gate API (F48-1,
NEW-02) plus one Low (NEW-01), so a malformed or absent board is not yet
fail-closed.

## Technical vs economic result

- **Technical:** source-verified against `validity/gates.ts`,
  `validity/publish-gate.ts`, `validity/evidence.ts`, `runner/rankability.ts`,
  `validity/capabilities.ts`.
- **Economic:** not applicable; no NAV claim.

## Enhancement pass

Re-verified against current source: 2 confirmed, 1 corrected, 0 invalidated,
2 new (1 Medium, 1 Low). F48-1 and F48-2 still reproduce; F48-3 was corrected
(the detailed doc sentence already matches the code). NEW-02: with no
`--board`, V10 trusts a `rankedAttemptCount` declared in the evidence file, so
the "missing board fails closed" contract is not met. NEW-01: board entries
with a missing/invalid `runCount` are silently dropped from the smallest-count
computation. Runtime not re-probed. See [findings-and-fixes.md](findings-and-fixes.md).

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
2 Medium (F48-1, NEW-02), 3 Low (F48-2, F48-3, NEW-01).

## Evidence

See [verification.md](verification.md).
