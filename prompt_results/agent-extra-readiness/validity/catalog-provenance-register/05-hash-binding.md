# Stage 5 - Hash binding

## Does the bundle hash actually bind the tagged constants used by the run?

**Yes for the catalog tables, and for the registers as a whole
(source-verified).**

- Every catalog table is hashed by `hashCatalogBundle` (loader.ts:420-456),
  so a changed price constant changes the hash.
- Both registers are hashed via `hashCatalogProvenance` (loader.ts:335-341),
  so re-tagging a constant changes the hash too.
- Run provenance carries the bundle hash (`catalogHash` in
  `ResultProvenanceSchema`, and `lat.md/catalog#Catalog bundle`).
- `restoreRun` refuses a snapshot whose stored hash differs from the loaded
  catalog (`lat.md/catalog#Catalog bundle`), so replay cannot switch data.

## What it does not bind

- It binds register *contents*, not register *coverage*: an untagged constant
  contributes its catalog value to the hash but nothing proves a register row
  exists for it.
- It does not bind the operator evidence file bytes (only the declared hash
  string in the register), so a modified evidence file does not move the
  bundle hash - `verifyOperatorEvidenceIntegrity` is the only check and it has
  no caller.
