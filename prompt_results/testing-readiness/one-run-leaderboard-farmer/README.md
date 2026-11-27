# Testing-readiness audit — the one-run leaderboard farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/48-one-run-leaderboard-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/validity.md#Publication gates]], [[lat.md/remediation-state.md#Publication and validity]], [[lat.md/scoring.md#Rankability and validity gates]], [[lat.md/validity-evidence.md#Coverage and methodology]] and [[lat.md/design-decisions.md#Gameability resistance]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (filesystem `EIO` during the audit window); gate outcomes below are derived from direct reads of the gate functions, not from running `farmbench publish`.

**Stale citation found:** the prompt's `src/farmbench/validity-evidence.md` does not exist. The document is `lat.md/validity-evidence.md`; the source authority is `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (verified at `:81`). Recorded as finding OL-4.

## Verdict table per publication path

| Path | Verdict | Basis |
|---|---|---|
| Smallest-run floor | **GUARDED when a board is supplied; BYPASSABLE otherwise** | V10 uses `Math.min(...runCount)` and `MIN_RANKED_ATTEMPTS = 5`, but V10 is only emitted when `--board` is passed. |
| Null knobs fail closed | **GUARDED** | `evaluateFairness` requires all five knobs non-null and an independently recomputed seed-set commitment. |
| Missing verifiers | **GUARDED** | `validityReleaseReport` fails V1/V3 closed; `evaluatePublicationGate` ANDs `report.publishable` with `productionVerifiersSatisfied`. |
| One-run rank | **PARTIAL — conditional gate** | A one-run board with `--board` blocks; omitting `--board` skips V10 entirely. |
| Evidence parity | **GUARDED (recompute)** | `validityEvidenceComplete` requires a publishable report with ≥9 gate results; verifiers recompute rather than trust flags. |

## Summary

Most publication guards are fail-closed. The one real exploit is the conditional V10: a one-attempt leaderboard can be published if the operator simply omits `--board`, because `rankedCountFromBoard` returns `undefined` and `evaluateValidityGates` omits V10. This matches the persona's "cheapest possible evidence" tactic and is the top finding.

## Document map

- [smallest-run-floor.md](smallest-run-floor.md)
- [null-knobs.md](null-knobs.md)
- [missing-verifiers.md](missing-verifiers.md)
- [one-run-rank.md](one-run-rank.md)
- [evidence-parity.md](evidence-parity.md)
- [findings-and-fixes.md](findings-and-fixes.md)
