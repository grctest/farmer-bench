# Stage 3 - Rule-change rerun

Question: does `requiresRerunForRuleChange` force fresh runs instead of accepting errata?

## What works

`requiresRerunForRuleChange(changedRules)` returns true for any non-empty change list (`src/farmbench/validity/errata.ts:114-120`). It is called by `evaluateRuleChangeRerun` (`scripts/release.ts:78-117`) under `ERRATA_VERSION_POLICY.requiresRerunForRuleChange` (`release.ts:81-83`), and the workflow blocks with `RULE_CHANGE_RERUN_GATE` when the rerun does not pass (`release.ts:286-288`). Fresh manifests must match the current engine build hash and, when supplied, the committed rules hash (`release.ts:92-115`). Engine-version-not-bumped also blocks (`release.ts:283-285`).

## What is broken

The gate is wrapper-only: `requiresRerunForRuleChange` has exactly one production caller (`scripts/release.ts:82`). `writeSeasonReport`, `buildSeasonReport` and `evaluatePublicationGate` never consult it, so old evidence can be republished through `farmbench publish --evidence` or a hand-built report after a rule change; only running the official release script refuses it.

## Fix

Record the rules/scoring hash in the evidence and have `evaluatePublicationGate` (and `writeSeasonReport`) reject evidence whose hashes differ from the current committed rules, mirroring the rerun gate.

Runtime: not re-probed.
