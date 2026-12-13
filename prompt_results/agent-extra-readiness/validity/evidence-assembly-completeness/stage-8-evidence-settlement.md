# Stage 8 - Evidence and settlement

Question: does an incomplete bundle produce an observable publication block, or is it advisory?

## Assessment

An observable block, with one caveat.

- Absent mandatory sections produce failing `missing()` gates (`src/farmbench/validity/gates.ts:1000-1002`), a non-publishable report, a nonzero `--collect` exit (`scripts/validity-gates.ts:665-687`), an aborted release (`scripts/release.ts:290-299`) and a `publish` refusal through `validityEvidenceComplete` (`src/farmbench/validity/publish-gate.ts:68-91`).
- The `missing` array names the failed gate ids in the collection artifact (`scripts/validity-gates.ts:679`).

Caveat: "complete" is profile-dependent. The mandatory set is V1-V9/V13; V10-V12 are conditional, and the strict profile is never selected from the CLI because `evaluatePublicationGate` ignores a `--strict` argument (`profile` defaults to `'default'` at `src/farmbench/validity/publish-gate.ts:50` and nothing parses the flag). An incomplete-by-strict bundle can publish.

## Fix

Parse `--strict` in `evaluatePublicationGate` and use it in the release publish step; add the V12 collector (see `../v9-tool-boundary-security/stage-6-seed-disclosure.md`).

Runtime: not re-probed.
