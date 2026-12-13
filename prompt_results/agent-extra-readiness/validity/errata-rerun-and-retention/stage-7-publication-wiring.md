# Stage 7 - Publication wiring

Question: does any release path refuse stale evidence after a rule change or a bad replacement?

## What works

- Rule change: `runReleaseWorkflow` calls `evaluateRuleChangeRerun` (`scripts/release.ts:254-272`) and blocks when reruns are required but stale (`release.ts:286-288`); a non-bumped engine version also blocks (`release.ts:283-285`).
- Replacement: `writeSeasonReport` rejects malformed replacement chains (`src/farmbench/season/reports.ts:593-595`, `:637-676`), so a season report cannot be written with a non-harness replacement.
- Errata: `errataGateEvidence` (`src/farmbench/validity/errata.ts:128-143`) is attached to the V9 capability report as advisory metadata (`src/farmbench/validity/capabilities.ts:333-349`); `pass` ignores it. The errata register's own `requiresRerun` flag is not read by `release.ts`.

## What is broken

`farmbench publish --evidence` (`src/farmbench/cli.ts:273-292`) does not consult rule-change freshness or the errata register; only the release wrapper does. An errata record with `requiresRerun: true` would only affect the advisory `errataGateEvidence` field, never a verdict. So stale evidence can be published outside the release script, and the errata policy is not a gate.

## Fix

Move the rerun decision into `evaluatePublicationGate` (it already receives the evidence JSON), and make `errataGateEvidence.requiresRerun` fail a mandatory gate.

Runtime: not re-probed.
