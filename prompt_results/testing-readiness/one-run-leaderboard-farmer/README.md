# One-run leaderboard farmer - re-run report

Prompt: `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`
Scope: publication gates - V10 small-sample floor, V1 fairness knobs, missing
verifiers, one-run rank, evidence parity.
Re-run against current source on 2026-12-18, seed `1`.

## Verdict

**Fail-closed publication holds on the tested paths, with one board-parsing
gap.** A board carrying one run plus a large run is rejected by V10 on the
smallest count; an all-null fairness model fails V1; a missing V10 verifier
fails V10; a missing V1/V3 verifier fails those gates. The gap: a board entry
without a safe-integer `runCount` is silently ignored instead of failing
closed, so a board with a 10-run entry and a malformed entry can pass V10.

- Findings: 1 Medium, 2 Info.
- Technical result: one-run and null-knob attempts cannot publish through the
  validity/publish CLI.
- Economic result: **not applicable** - publication-gate test, not a strategy.
  No scored run was made.

## Evidence posture

Source-first over `validity/gates.ts`, `validity/publish-gate.ts`,
`validity/evidence.ts`, `validity/capabilities.ts`, `runner/rankability.ts` and
`runner/results.ts`, plus a runtime probe of `evaluatePublicationGate` with
crafted evidence and board JSON. Labels: `source-verified (file:line)`,
`runtime-probed`, `historical`.

## Documents

| File | Surface |
| --- | --- |
| [01-v10-sample-floor.md](01-v10-sample-floor.md) | Smallest-run board count, floor of five, one-run board, malformed board entries |
| [02-fairness-null-knobs.md](02-fairness-null-knobs.md) | All-null knobs versus V1 and its verifier |
| [03-verifiers-and-completeness.md](03-verifiers-and-completeness.md) | Missing verifiers, gate completeness, default vs strict profile |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | What was verified, what was not, commands used |

## Key sources

- `lat.md/validity.md#Publication gates`, `#Publication and validity`
- `lat.md/scoring.md#Rankability and validity gates`
- `lat.md/validity-evidence.md#Coverage and methodology`
- `lat.md/design-decisions.md#Gameability resistance`
- `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
- `src/farmbench/runner/rankability.ts#isSmallRankedSample`, `#isRankable`
- `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`
- `src/farmbench/validity/evidence.ts#validityEvidenceComplete`
