# Missing verifiers

**Verdict: GUARDED.** Absent verifier results fail V1/V3 closed and the publication gate ANDs a second verifier-satisfaction check.

## Design intent

The prompt expects "an absent verifier must produce `publishable:false` with a named gate." [[lat.md/validity.md#Independent verifiers]]: "a missing verifier result fails closed... V3 requires each archive to carry `checksumValid`, `requiredRecordsPresent` and `reportMatchesSavedScore`, then calls the archive verifier and checks its returned `rootHash` is a non-empty string equal to the submitted root; with no verifier every archive fails."

## Source trace (source-verified)

- `src/farmbench/validity/gates.ts:374-405` `evaluateArchives(archives, verifyArchive)`: if `verified === null || verified.checksumValid !== true`, the archive is failed (`:390`); the evidence string names the missing verifier (`:405`).
- `src/farmbench/validity/gates.ts:250-256` `validityReleaseReport` sets `publishable` only when every gate passes and returns per-gate evidence strings.
- `src/farmbench/validity/publish-gate.ts:44-49` creates production verifiers, calls `validityReleaseReport`, then `productionVerifiersSatisfied(evidence, production)`; `allowed = report.publishable && verifiersSatisfied`.
- `:50-57` `reason` names the failing gate ids when `publishable` is false, otherwise `verifier results were null or mismatched`.
- `src/farmbench/validity/capabilities.ts:230-262` `capabilityEnforcementReport` defaults `declaredToolsOnly` to `false` without declared/exposed arrays — a missing boundary check fails V9 closed.
- `src/farmbench/cli.ts:216` routes `validity`/`publish` through `evaluatePublicationGate`.

## Observed state changes / rejection codes (source-derived)

- Missing archive verifier → V3 fails with a named gate id in `reason`; `allowed:false`.
- Missing seed verifier → V1 fails (see [null-knobs.md](null-knobs.md)); `allowed:false`.
- No publication artifact is emitted on a false decision; `publish` is documented as an explicit dry run ([[lat.md/cli-and-operations.md#Command surface]]).

## Assessment

Pass. No finding.
