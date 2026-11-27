# Stage 3: Identity gates

**Auditor question.** Check specialtyIdentityGates; do cleanoutComplete, isolationDistanceMet, offTypeToleranceMet and refugeComplianceMet all fail closed?

## Design claim

Each gate must independently block the premium when its required document has no evidence.

## Source-verified evidence

`engine/specialty-contracts.ts#specialtyIdentityGates` (`:1128-1179`) calls `isolationDistanceMet` (`:1152`, def `:255`), derives cleanout via `cleanoutEvidenceStatus` (`:226-245`), calls `offTypeToleranceMet` (`:281`) and `refugeComplianceMet` (`:378`), and sets `allMet` by `Object.values(gates).every(Boolean)`. Gates whose document is absent from `SPECIALTY_PROGRAMME_TERMS` are waived by design; gates with a required document but no evidence fail closed. `specialtyIdentityFailures` lists failed gates.

## Runtime / artifact evidence

Source-verified; no gate-failure dispatcher probe was run.

## Verdict

**WORKS — all four named helpers are consumed by the AND gate.**

## Fix

None; document the document-scoped waiver in `get_specialty_terms` so agents know which gates apply.

