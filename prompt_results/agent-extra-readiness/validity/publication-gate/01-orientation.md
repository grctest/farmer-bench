# Stage 1 - Orientation

## What the docs promise

- `lat.md/validity.md#Publication gates`: ten gates (V1-V9, V13) are always evaluated; V10-V12 are conditional; `ValidityGateId` names them and `GATE_NAMES` is authoritative.
- `lat.md/validity.md#Independent verifiers`: "Gates accept verifiers so published evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed without them."
- `lat.md/validity.md#Publication and validity`: `validityReleaseReport` requires verifiers; missing or null verifier results fail V1/V3 closed; `evaluatePublicationGate` refuses to publish without them.
- `lat.md/validity-evidence.md#Baselines`: reference evidence is recomputed by `scripts/check-reference-year.ts` against committed seeds.

## What the agent can see

**source-verified.** `ValidityGateId` (gates.ts:21-34) is a closed union of
`V1..V13`, and `GATE_NAMES` (gates.ts:302) has one human name per id. The
mandatory set `MANDATORY_GATE_IDS` (gates.ts:319-330) is V1-V9 plus V13.
`STRICT_RELEASE_GATE_IDS` (gates.ts:334) adds V10-V12. These are exported on the
ops validity barrel (`src/farmbench/public/ops-validity.ts`), so an operator or
agent tooling can enumerate them.

## What is not visible

- Nothing in the docs or the code exposes, to an agent playing a season, which
  gate requires an independent verifier. `ValidityVerifiers` is a release-side
  type (gates.ts:127-156); no tool-registry entry surfaces it during play.
- The `release.json` checks list (written by `scripts/release.ts#writeReleaseJson`)
  records step exit codes, not per-gate verifier provenance.

## Assessment

Orientation is adequate for an operator running the release scripts, and weak
for an in-season agent: gate identity exists, but the verifier requirement is
only observable by reading source.
