# Stage 7 — Publication wiring

Verdict: partial. Evidence: source-verified + runtime-probed.

`scripts/release.ts#runReleaseWorkflow:147-174` is the only publication path that refuses stale evidence after a rule change (`evaluateRuleChangeRerun` → `blockedBy: 'rule-change-rerun'`). The rule is gated on `options.changedRules`/`rerun` being supplied (`:147-161`); a plain dry run without those inputs does not evaluate it.

No release step checks adapter drift or replacement state. `scripts/validity-gates.ts#runCollection:585-597` emits evidence/report/baseline fields with no drift or replacement section, and `publish-gate.ts#evaluatePublicationGate:28-74` decides from gates/verifiers/completeness only (E16-F4).

Fix: supply `rerun` evidence from committed manifests in release, add `policyChecks` to collection/publish output and a V-gate for policy failures.
