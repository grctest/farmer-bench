# Stage 3 - Rule-change rerun

## Does `requiresRerunForRuleChange` force fresh runs instead of accepting errata?

**In the release wrapper: yes. In the errata register: advisory
(source-verified).**

- `requiresRerunForRuleChange(changedRules)` (errata.ts:114-118) is simply
  `changedRules.length > 0`.
- Live callers: `scripts/release.ts#evaluateRuleChangeRerun` (release.ts:84-132),
  invoked from `runReleaseWorkflow` (269-288). It builds rerun evidence from
  `readChangedRuleFiles` (git diff of `src/farmbench` since the pinned
  `lastSuccessfulRelease` revision), adds `engine_build` when the engine version
  changed, and requires at least one fresh manifest whose `engineBuildHash`
  equals `ENGINE_VERSION` and (when committed) whose `rulesHash` matches.
  Failure sets `blockedBy = 'rule-change-rerun'`.
- The errata register's per-record `requiresRerun` is consumed only by
  `errataGateEvidence` (errata.ts:128-144), which
  `capabilityEnforcementReport` attaches as `errataGateEvidence`
  (capabilities.ts:363-370); the docs say that field does not affect `pass`.
- `farmbench publish` does not call `requiresRerunForRuleChange` at all.

## Consequence

A rule change forces a rerun only when the release wrapper runs. An agent or
operator publishing through `farmbench publish` can republish old evidence
unless some other gate (scoring hash binding in V1) catches the mismatch - and
V1 would need the committed scoring hash to differ from the live one, which it
does when evidence was built under the old policy.
