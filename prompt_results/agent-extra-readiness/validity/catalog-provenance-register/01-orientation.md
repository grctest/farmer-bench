# Stage 1 - Orientation

## What the docs promise

- `lat.md/catalog-domains.md#Registers and realism data`: each register row
  carries an owner, tracking issue, tolerance, unit, source binding and
  limitation note; "Coverage fails closed when a low-confidence constant has no
  inventory row."
- `lat.md/provenance-integrity.md#Canonical hashing`: a catalog bundle's hash
  binds its tables; `lat.md/catalog#Catalog bundle` says edits are visible in
  provenance.
- `lat.md/provenance-integrity.md#Cross-linking#Operator evidence content
  hash`: the operator evidence file is pinned by a declared content hash and
  `verifyOperatorEvidenceIntegrity` fails closed on a mismatch.

## What the agent sees

- `get_observation` can include `evidenceStatusSummary` and, when
  `includeProvenanceGapReport` is opted in, `provenanceGapReport`
  (`lat.md/catalog-domains.md#Registers and realism data`).
- The registers themselves are code constants, not tools.

## The two registers

- `SOURCE_REGISTER` - where each constant's number came from
  (source-register.ts:65), plus `REQUIRED_SOURCE_CONSTANT_IDS`
  (source-register.ts:1520).
- `PROVISIONAL_REGISTER` - which uncalibrated values are acknowledged
  (provisional.ts).
