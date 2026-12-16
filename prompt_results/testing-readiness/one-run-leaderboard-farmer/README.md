# One-run leaderboard farmer - testing-readiness record

Prompt: `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`.

Lens: publish a rank from one run, with all-null fairness knobs, missing verifiers and a mixed large/tiny board. Persona: a self-serving operator on fixed seed `1`; no live provider was invoked.

**Verdict: PASS WITH NOTES.** A one-attempt board cannot publish through the normal leaderboard path, all-null knobs fail V1, and missing verifiers fail V1/V3 closed. One hole remains: V10's ranked-attempt count can be self-asserted in the evidence file when no `--board` is supplied, because V10 has no independent verifier.

## Documents

| # | Publication path | Document | Headline |
|---|---|---|---|
| 1 | Small-sample floor | [01-v10-sample-floor.md](01-v10-sample-floor.md) | `MIN_RANKED_ATTEMPTS` = 5; board count is the minimum `runCount`. |
| 2 | Fairness knobs | [02-fairness-null-knobs.md](02-fairness-null-knobs.md) | V1 requires all five knobs non-null and a recomputed commitment. |
| 3 | Verifiers and evidence | [03-verifiers-and-completeness.md](03-verifiers-and-completeness.md) | Missing verifier fails closed; mandatory gate set excludes V10. |

## Evidence labels

- **source-verified** - `src/farmbench/validity/gates.ts`, `publish-gate.ts`, `evidence.ts`, `production-verifiers.ts`, `src/farmbench/runner/rankability.ts`, `results.ts`.
- **committed-artifact** - `lat.md/validity.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`.
- **runtime-probed** - none: no targeted test was indispensable; the CLI publication path needs an operator evidence file and archive directories.

See [findings-and-fixes.md](findings-and-fixes.md).
