# Testing prompt: The one-run leaderboard farmer

Audit report for `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`, re-derived from the current tree on 2026-12-29. Evidence classes: `doc-verified`, `source-verified`, `runtime-probed` (fixed-seed library/CLI probes; no live model provider invoked).

## Verdict

**Gate core holds, but the leaderboard CLI still emits a one-run rank and production V1 cannot pass.**

The V10 sample gate uses the smallest `runCount` on a board, `MIN_RANKED_ATTEMPTS` is 5, all-null fairness knobs fail V1, and missing verifiers fail closed with the gate id named in both the report and the refusal reason. The `farmbench publish`/`validity` CLI refuses a one-run board with `allowed: false` and `publish refused: gates failed: ... V10 ...`.

However, `farmbench leaderboard` still writes a ranked one-run board (`leaderboard.json` with `rank: 1` and `smallSample: true`) and exits `0` after emitting a V10 warning. The production V1 seed-set verifier is also wired to a different hash regime than the manifest fairness recomputation, so V1 can never pass when `--season-seed` and `--attempts` are both supplied (an existing regression test fails today).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| V10 floor is `MIN_RANKED_ATTEMPTS = 5` | pass | `doc-verified`, `source-verified`, `runtime-probed` |
| V10 uses the smallest `runCount` on a mixed board | pass (`10 + 1 -> 1`) | `source-verified`, `runtime-probed` |
| All-null fairness knobs fail V1 | pass (`runKnobsPinned=false`) | `source-verified`, `runtime-probed` |
| Missing verifier fails closed and names the gate | pass (`publishable:false`, gate evidence `verifier missing`) | `source-verified`, `runtime-probed` |
| One-run board refused by `publish`/`validity` CLI | pass | `source-verified`, `runtime-probed` |
| One-run board written with rank by `farmbench leaderboard` | **finding (F2)** | `source-verified` |
| V10 board-only verification accepts malformed/count-only rows | **finding (F4)** | `runtime-probed` |
| Production V1 seed-set verifier matches fairness recomputation | **finding (F1)** | `runtime-probed`, failing test |
| `validityEvidenceComplete` evidence parity | fail-closed, but `requireAllGates:false` is dead | `source-verified` |
| Agent-facing tool can publish a leaderboard | no (none registered) | `source-verified` |

## Report contents

- [01-v10-sample-floor.md](01-v10-sample-floor.md) — smallest-run floor and board parsing
- [02-fairness-null-knobs.md](02-fairness-null-knobs.md) — V1 null-knob fail-closed and production hash mismatch
- [03-verifiers-and-completeness.md](03-verifiers-and-completeness.md) — missing verifiers, evidence completeness, capability report
- [04-one-run-rank-and-publication-paths.md](04-one-run-rank-and-publication-paths.md) — every publication path, rejection codes, state changes, score effects
- [05-evidence-parity-and-state-effects.md](05-evidence-parity-and-state-effects.md) — gate evidence vs recomputed values, state/score effects
- [06-runtime-probe-log.md](06-runtime-probe-log.md) — reproduced probes and outputs
- [verification.md](verification.md) — source and doc anchor verification
- [findings-and-fixes.md](findings-and-fixes.md) — findings ranked by severity with symbol-level fixes

## Method

- Read `lat.md/validity.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`, `lat.md/design-decisions.md` and `README.md` first, then inspected the cited `src/` symbols.
- Ran fixed-seed harness probes against `evaluateValidityGates`, `validityReleaseReport`, `validityEvidenceComplete`, `capabilityEnforcementReport`, `evaluatePublicationGate`, `createProductionVerifiers` and `fairnessRecomputationFromAttempts`.
- Ran the existing contract test `tests/unit/validity/mandatory-gates-fail-closed.test.ts` to confirm the V1 divergence is live.
- No source, test, catalog, config or `lat.md` file was modified.

