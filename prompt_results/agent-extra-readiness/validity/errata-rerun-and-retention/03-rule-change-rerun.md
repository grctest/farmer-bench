# Stage 3 — Rule-change rerun

Verdict: works in the release workflow. Evidence: source-verified + runtime-probed.

`errata.ts#requiresRerunForRuleChange:103-107` returns `changedRules.length > 0`. New since the stale audit, `scripts/release.ts#evaluateRuleChangeRerun:63-91` combines it with `ERRATA_VERSION_POLICY.requiresRerunForRuleChange`, classifies manifests as fresh when the committed `rulesHash` matches or `runNumber > 1` (with a non-empty seed), and returns `pass: fresh.length > 0`. `runReleaseWorkflow:147-174` computes `rerun` and blocks with `RULE_CHANGE_RERUN_GATE` before executing any command (`:172-174`), recording the summary in `release.json` (`:241`).

Probes: `changedRules:[]` → `{required:false, pass:true}`; `['rulesHash']` with one stale and one fresh manifest → `{required:true, stale:['old'], fresh:['fresh'], pass:true}`; with only stale manifests → `pass:false`.

Gap: V1 fairness still compares models only to each other (E16-F4).
