# Stage 7 - Publication attempt

Question: publish with the untagged constant through the public tool surface; is it rejected?

## What works

`writeSeasonReport` (`src/farmbench/season/reports.ts`) re-checks the stored `catalogProvenance` against `hashCatalogProvenance()` (`reports.ts:619-623`) and refuses a mismatch, and `assertPublishableValidity` (`reports.ts:601-603`) rejects a report whose stored validity differs from the release. `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:47`) refuses unless every gate and verifier passes plus evidence is complete (`publish-gate.ts:74-92`).

## What is broken

- The season-report check compares registers only. An untagged catalog price does not alter `hashCatalogProvenance`, so the check passes (stage 6).
- `evaluatePublicationGate` never receives or compares a catalog hash. `MANDATORY_GATE_IDS` (`src/farmbench/validity/gates.ts:287-298`) contains V1-V9 and V13, none of which is a catalog-provenance gate.
- Operator-evidence integrity is additive, not required: `publish-gate.ts:96` reads it and `:122-125` includes it only when present *and* valid; an absent report is silently omitted from the result and cannot fail the gate. `operatorEvidenceIntegrityValid` (`gates.ts:414`) also shape-checks only (it trusts `verified === matches`, not the evidence file).

So a run built from a catalog with an injected price constant can be published; the only provenance evidence on the artifact is a digest that is blind to the injection.

## Fix

Add a mandatory publication gate that recomputes `hashCatalogBundle` against the expected catalog digest for the release (or re-derives the constant-to-register map and requires totality), and make `operatorEvidenceIntegrity` required-and-verified rather than optional-additive.

Runtime: not re-probed.
