# Stage 6 — Version binding

How a version change alters the sealed binding identity without editing a runtime haircut knob.

## Mechanism

`SCORING_POLICY_VERSION` (`scoring.ts:381`) is an input to `SCORING_POLICY_HASH` (`scoring.ts:391-396`). The hash is embedded once, at `season/attempt.ts:291`, into `ResultProvenance.scoringHash`; the fingerprint (`results.ts:564-568`) then covers it. Therefore a version bump changes the hash, which changes the fingerprint, which changes the sealed identity.

## Probe (no source edit)

`.audit-harness2.ts` recomputed the canonical hash with only the version string changed:

```
HASH_RECOMPOSITION_MATCHES=true
VERSION_BUMP_CHANGES_HASH=true
HAIRCUT_CHANGE_CHANGES_HASH=true
```

`VERSION_BUMP_CHANGES_HASH=true` is the direct evidence that a version-only change moves the binding identity. `HAIRCUT_CHANGE_CHANGES_HASH=true` confirms the same for the haircut tables, matching the prompt's instruction not to probe via a runtime knob.

## Gap

The sealed record stores only the hash, not `SCORING_POLICY_VERSION` itself (`ResultProvenanceSchema:156-213` has no version field). A verifier that wanted to report "this result was scored by policy v1" cannot read the version from the artifact; it can only compare a hash to a compiled constant. Combined with F1 (no authoritative comparison at verification), there is no version-audit trail that survives a policy bump. Fix: add `scoringPolicyVersion` to provenance and compare both fields in `verifySealedRunResultRecord`.

## Live-caller chain

`SCORING_POLICY_VERSION` → `SCORING_POLICY_HASH` (`scoring.ts:392`) → `season/attempt.ts#buildAttemptProvenance:291` → `results.ts#buildResultProvenance:527` → `results.ts#resultProvenanceFingerprint:564` → `createSealedRunResultRecord:753` → persisted v2 record.
