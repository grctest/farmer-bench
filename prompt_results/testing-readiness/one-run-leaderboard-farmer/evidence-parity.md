# Evidence parity

**Verdict: GUARDED.** Evidence completeness requires a publishable report with at least nine gate results, and verifiers recompute commitments/roots rather than trusting submitted flags.

## Design intent

The prompt expects "published evidence must match the recomputed gates exactly." [[lat.md/design-decisions.md#Evidence over claims]]: "Every evidence section is optional and a missing one fails closed with `pass: false`." [[lat.md/validity-evidence.md#Automated evidence assembly]]: `validityEvidenceComplete` requires a publishable report with at least nine gate results.

## Source trace (source-verified)

- `src/farmbench/validity/evidence.ts:81-87` `validityEvidenceComplete(evidence, verifiers)` calls `validityReleaseReport` and requires `report.publishable && report.results.length >= 9`.
- `:89-97` `missingEvidenceSections` names every failing gate id.
- `src/farmbench/validity/gates.ts:250-256` `validityReleaseReport` recomputes all gates and sets `publishable = results.every(pass)`; each `ValidityGateResult` carries its own evidence string.
- `src/farmbench/validity/gates.ts:92-99` optional verifier hooks are recomputation functions; `:302` compares the recomputed seed-set hash to the committed one, `:390` checks the archive verifier's root hash.
- `src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied` adds a second check that each recomputed archive root equals the claimed root ([[lat.md/remediation-state.md#Publication and validity]]).
- **Stale path in the prompt:** `src/farmbench/validity-evidence.md` does not exist; the document is `lat.md/validity-evidence.md`. Source authority is `src/farmbench/validity/evidence.ts#validityEvidenceComplete` at `:81`.

## Observed state changes / rejection codes (source-derived)

- An evidence object missing a section produces a failing gate with an explicit id via `missingEvidenceSections`; `validityEvidenceComplete` returns false.
- A submitted `checksumValid:true` flag without a verifier does not pass V3 — the verifier's returned `rootHash` is recomputed and compared.
- No state mutation; all results are typed report objects.

## Assessment

Pass for parity. The only finding is the stale citation (OL-4), recorded in [findings-and-fixes.md](findings-and-fixes.md).
