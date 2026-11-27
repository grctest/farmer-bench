# Stage 3 — Rule-change rerun

`requiresRerunForRuleChange(changedRules)` (`src/farmbench/validity/errata.ts:103`) returns `changedRules.length > 0`. `ERRATA_VERSION_POLICY.requiresRerunForRuleChange` is `true` and `overwriteHistoricalEvidence` is `false`, so the documented rule is: a rule change must produce fresh runs, not an errata annotation.

## Live caller chain

- Definition: `src/farmbench/validity/errata.ts:103`.
- Production callers: **none** — no `src/` or `scripts/` module imports `validity/errata.ts`.
- Test callers: **none** either — `tests/unit/validity/scoring-validity.test.ts:55-59` imports only `createErrataRecord`, `ERRATA_VERSION_POLICY`, `recoverPlantedReportingBug` from that module. The function has zero callers anywhere in the repository.
- The only textual references are `lat.md/validity-evidence.md:29` and its `.cache` copy.

## `--seed 1` probe result

`probe-semantics.ts`: `requiresRerunForRuleChange([]) = false`, `requiresRerunForRuleChange(['rulesHash']) = true`.

Then the republish attempt was executed through the public CLI:

1. Wrote two evidence files with `probes/emit-evidence.ts`: `evidence-rules-v1.json` (`rulesHash:'rules-v1'`) and `evidence-rules-v2.json` (`rulesHash:'rules-v2-CHANGED'`, `scoringHash:'score-v2-CHANGED'`, and an `errata` entry with `requiresRerun:true`). Both have all V1–V9 sections passing.
2. `bun run validity:gates -- probes/evidence-rules-v1.json` → **exit 0**, `publishable: true`.
3. `bun run validity:gates -- probes/evidence-rules-v2.json` → **exit 0**, `publishable: true`, byte-identical gate results.

`probe-semantics.ts` confirmed the same at API level: `reportPassing.publishable: true` and `reportAfterRuleChange.publishable: true`, where the latter injected changed `rulesHash`/`scoringHash` plus an errata demanding a rerun.

Why: `ValidityEvidence` (`src/farmbench/validity/gates.ts:148-161`) has only `v1`…`v9` sections — no `errata`, `drift`, `rerun` or provenance-hash field. V1's `evaluateFairness` compares models **to each other**, not to a current canonical rules hash, so changing every model's `rulesHash` together passes. Extra top-level JSON fields are silently ignored.

Verdict: **Broken.** A rule change cannot force a rerun and cannot block republishing old evidence. Fix: extend `ValidityEvidence` with an `errata`/`rerun` section, call `requiresRerunForRuleChange` inside `evaluateValidityGates` (a new V10 or folded into V4), and have `scripts/validity-gates.ts#runCollection` compare the supplied evidence's rules/scoring hashes to the current build and return 1 when a rerun is required. See F1.
