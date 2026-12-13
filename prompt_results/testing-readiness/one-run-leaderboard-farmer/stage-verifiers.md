# Stage: verifiers

Design intent: `lat.md/validity-evidence.md#Coverage and methodology` says evidence must be complete and independently verified before publication. The prompt asks that an absent verifier produces `publishable:false` with a named gate.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | verifier results and reasons in the publication result (`src/farmbench/validity/publish-gate.ts:27-43`). |
| Reachable | Yes | CLI `validity` command. |
| Executed | Yes | `validityReleaseReport(evidence, verifiers)` (`publish-gate.ts:64-67`). |
| Effective | Yes | missing V1 commitment verifier fails V1; missing archive verifier fails V3. |
| Observable/recoverable | Yes | gate evidence names the missing verifier (`src/farmbench/validity/gates.ts:789-821`, `:737-746`). |
| Settled/durable | Yes | `productionVerifiersSatisfied` is part of `allowed` (`publish-gate.ts:67`, `:77-83`). |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **V1 commitment:** `commitmentVerified` requires `recomputeCommittedSeedSetHash` and an exact match (`gates.ts:681-687`).
- **V1 rules/scoring:** both hash bindings require their recompute verifiers (`:703-721`).
- **V3 archives:** a missing `verifyArchive` marks every archive failed (`:789-812`).
- **Production verifiers:** `productionVerifiersSatisfied` gates `allowed` independently of the report (`publish-gate.ts:67`, `:77-83`).
- **Evidence completeness:** `validityEvidenceComplete` runs the report again and checks mandatory ids (`src/farmbench/validity/evidence.ts:374-383`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates`, `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.
- **Evidence class:** source-verified.

## Notes

Absent verifiers fail closed with the gate named in the evidence string. No finding in this stage.
