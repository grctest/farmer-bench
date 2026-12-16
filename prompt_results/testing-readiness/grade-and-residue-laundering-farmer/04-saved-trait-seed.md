# Saved trait seed and stewardship audit

Covers `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
(committed-artifact) against source (source-verified).

## Authority

- `SAVED_TRAIT_SEED_FINE_CENTS` = 50,000 (`src/farmbench/engine/specialty-contracts.ts:378`).
- `plantingBlocked(usedSavedTraitSeed)` returns true for saved trait seed (381).
- `stewardshipAudit(savedTraitSeed)` (396) returns `{ blocked, code, fineCents }` and is the
  value the identity gates read for the `audit` gate.
- `specialtyIdentityGates` (specialty-contracts.ts) requires the audit gate when the
  programme declares a stewardship audit document, and fails closed when no evidence is
  recorded.

## Observed outcome

A saved-trait-seed lot cannot present a clean premium: the audit gate fails and the
settlement falls to the failed-lot price. The fine is published rather than silently
absorbed. There is no caller argument that sets `stewardshipAuditPassed`.
