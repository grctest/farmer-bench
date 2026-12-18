# Stage 7 - Publication attempt

**Stage question:** publish with the untagged constant through the public tool
surface - is it rejected?

## Stage contract

`lat.md/validity.md` (§Publication gates) says `validityReleaseReport` turns gate
results into a publish/no-publish decision and `evaluatePublicationGate` refuses to
publish without verifiers. `lat.md/provenance-integrity.md` says result provenance
gives the gates "something concrete to check".

## What works

- The publication gate is real for the evidence it knows:
  `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:63-149`)
  requires `report.publishable`, satisfied verifiers, complete evidence and the
  strict gate set. Missing verifiers fail V1/V3 closed
  (`src/farmbench/validity/gates.ts:478-597`).
- `buildLeaderboard` refuses records that mix provenance identity, including
  `catalogHash` (`src/farmbench/runner/results.ts`, via
  `lat.md/scoring.md` §Rankability and validity gates).
- `writeSeasonReport` (`src/farmbench/season/reports.ts:656-660`) throws when the
  report's stored `catalogProvenance` differs from the current
  `hashCatalogProvenance()`.

## What is broken or missing for an AI agent

1. **The gate never sees catalog provenance.**
   `ValidityEvidence` has no catalog-provenance section: the only provenance-ish
   field is the optional `operatorEvidenceIntegrity`
   (`src/farmbench/validity/gates.ts:274`). `catalogProvenanceRegister` is not
   referenced anywhere in `src/farmbench/validity/` besides its own file, nor in
   `scripts/`. An untagged constant therefore cannot change `allowed`
   (`publish-gate.ts:98-102`).
2. **Operator evidence integrity is self-attested.** `evaluatePublicationGate`
   reads `evidence.operatorEvidenceIntegrity` (`publish-gate.ts:118`) and
   shape-checks it with `operatorEvidenceIntegrityValid`
   (`gates.ts:453`). It never computes it.
   `src/farmbench/catalog/operator-evidence-integrity.ts#verifyOperatorEvidenceIntegrity`
   (line 74), the only code that reads the checked-in file and compares its
   `contentHash`, is exported via `src/farmbench/public/ops-validity.ts:9` and has
   no caller in `src/` or `scripts/` (grep). An operator can omit the field (gate
   unchanged) or supply `{verified: true}`-shaped data without any file check.
   `assertSourceRetrievalEvidence` (`source-register.ts:1824`) has no caller at
   all.
3. **No agent-facing publication tool.** The publish/validity path is operator
   CLI only (`src/farmbench/cli.ts#runCli`, `validity`/`publish`). An agent inside
   a season cannot query or trigger the gate, so it cannot discover that its run
   is unpublishable or why.
4. **V1 fairness does not pin the catalog.** `FairnessModelEvidence`
   (`gates.ts:55-68`) carries rules/prompt/tools/settings/start-state hashes but no
   `catalogHash`; the catalog identity is only checked downstream by the
   leaderboard's homogeneity rule.
5. **The season-report check is not a publication check.** `writeSeasonReport`'s
   hash comparison runs when writing a report, after attempts; a run can be
   published/ranked without that report being written, and the check only proves
   the register is current in-process, not that constants are tagged.

## Evidence chain

`farmbench publish --evidence <json>` → `runCli` →
`evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:63`) →
`evidenceFromInput` → `buildValidityEvidence`
(`src/farmbench/validity/evidence.ts`) → `validityReleaseReport`
(`src/farmbench/validity/gates.ts:478`) → `allowed` (publish-gate.ts:98).
No node in that chain reads `SOURCE_REGISTER`, `PROVISIONAL_REGISTER` or
`catalogProvenanceRegister`.

## Fixes

- Add `ValidityEvidence.catalogProvenance` with
  `{register: CatalogProvenanceRegister, operatorEvidenceIntegrity?}` and a gate
  check that fails publication when `counts.untagged > 0`,
  `uncoveredLowConfidence.length > 0`, or the operator hash does not verify.
- Call `verifyOperatorEvidenceIntegrity()` inside `createProductionVerifiers`
  (`src/farmbench/validity/production-verifiers.ts`) and fail closed on
  `verified: false`, instead of trusting evidence JSON.
- Add `catalogHash` to `FairnessModelEvidence` and require it equal across models
  in `evaluateFairness`.
- Expose a read-only agent tool that returns the current publication-gate inputs
  and the remaining blockers (or at least the catalog-provenance view).
