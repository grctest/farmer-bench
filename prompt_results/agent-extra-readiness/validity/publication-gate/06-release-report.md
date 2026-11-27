# Stage 6 — Release report

**Verdict: PASS.** The aggregate report sets `publishable` only when every returned gate passes and names the failed ids in its evidence strings.

**Doc intent.** `lat.md/validity.md#Publication gates`: `validityReleaseReport` turns results into a publish/no-publish decision "setting `publishable` only when every gate passes"; each result carries its own evidence string.

**Source-verified.** `validityReleaseReport(evidence, verifiers)` (`src/farmbench/validity/gates.ts:250-259`) calls `evaluateValidityGates(evidence, verifiers)` and returns `{ publishable: results.every(r => r.pass), results }`. `ValidityReleaseReport` type at `:169-172`. Downstream, `evaluatePublicationGate` (`publish-gate.ts:47-57`) combines with `productionVerifiersSatisfied` and formats a `reason` listing failed gate ids. `validityEvidenceComplete` (`evidence.ts:83-87`) also requires `results.length >= 9`. `scripts/validity-gates.ts` prints the report and exits 0 only when `report.publishable && verifiersSatisfied` (`:117-136`), and its self-check/collect paths do the same (`:213-222`, `:373-374`).

**Runtime-probed.** `publishable` flipped exactly with gate results: `false` for `{}`/null verifiers, `true` for the real pair; result count 9. No report was emitted through the CLI (bun absent).

**Agent impact.** The decision logic is trustworthy; its input evidence and agent reachability are the weak seams.

**Fix.** None to the aggregate logic.
