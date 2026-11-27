# Stage 3 — Identity gates

Failed identity and cleanout gates must block a non-conforming lot. Current source fails closed when required evidence is absent, and it now ships producers for isolation and sampling — both were v1 gaps.

## What works

- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:760-810`) waives a gate only when its document is not part of the programme (`has()` at `:770-771`); otherwise it requires real persisted fields: isolation needs finite `isolationDistanceM`/`isolationRequiredM` and `isolationDistanceMet` (`:776-785`), cleanout needs `cleanoutEvidenceStatus(...) === 'met'` (`:786-790`), off-type needs a recorded `offTypePct` (`:791-793`), and audit needs `stewardshipAuditPassed` (`:798-799`). `allMet` is the conjunction (`:809`). [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
- `cleanoutComplete` (`:242-247`) delegates to `cleanoutEvidenceStatus` (`:227-239`), which classifies a 0/0 log as `no_evidence` rather than `met`; this closes the v1 "unevidenced zero counts as complete" hole.
- `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:250-341`) rebuilds evidence from seed chain, work orders, hygiene records, bin prep and lot/field identity (`:255-336`) and only sets `isolationDistanceM` when a real measurement exists (`:291-293,315-319`). It no longer defaults distance to the required value.
- Producers exist: `sample_lot` (`:559-623`) persists the derived record on the lot and field; `record_isolation` (`:627-690`) writes a measured distance with `IP_ISOLATION_REQUIRED_M` (`:672-676`).
- The live settlement rejects with `IDENTITY_GATES_FAILED`, the failed gate names, and `enablingTool: 'sample_lot'` when `!gates.allMet` (`:963-978`). [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]

## What is broken or missing for an AI agent

- `record_isolation` accepts `distanceM` from the caller (`:648-657`); it is a declaration, not an independently measured agronomic value. A cooperating agent can self-certify isolation, so the gate is fail-closed but still caller-declared.
- `file_specialty_document` (`:494-520`) only checks that the document id is in `terms.documents` and appends the string to `contract.documents`; it does not tie `isolation_record`/`cleanout_log` to the persisted identity record. The document gate and the identity gate are parallel checks, not one chain.
- `specialtyIdentityFailures` includes advisory gate names such as `cleanoutEvidence` alongside booleans (`specialty-contracts.ts:743-753,815-817`), so a rejected agent sees mixed-type failure names that need interpretation.

## How to fix

1. Derive isolation distance from field geometry or an inspected record rather than a bare caller number; echo `ignoredArgs` when a caller supplies it.
2. Make `file_specialty_document` require the underlying state-backed evidence for evidence-bearing document ids, or state clearly in its description that filing is paperwork only and gates are checked at settlement.
3. Separate advisory failure detail from blocking gate ids in the rejection payload.

## Evidence

`specialty-contracts.ts:223-247,760-818`; `markets-specialty.ts:250-341,494-520,559-690,963-978`; `tests/unit/engine/ip-identity-state-gates.test.ts`. Source-verified; probe unavailable. [[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
