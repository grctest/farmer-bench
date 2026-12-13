# Stage 2 - Terms

Are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a
copied constant?

## What works

`SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:669-1033`)
is the single table read by every specialty consumer:

- `sign_specialty_contract` -> `specialtyProgrammeTerms`
  (`src/farmbench/tools/registry/markets-specialty.ts:413`), premium/unit/slots/
  recurring (`markets-specialty.ts:507-516`), document validation
  (`markets-specialty.ts:582-593`).
- `get_specialty_terms` (`markets-specialty.ts:796`).
- `specialtyIdentityGates` (`specialty-contracts.ts:1198-1206`) reads
  `terms.documents`, `terms.approvedSkuIds`, `terms.requiresStewardshipAudit`.
- `specialtyProgrammePremiumCentsPerBu` (`specialty-contracts.ts:1049-1059`),
  `specialtyProgrammeUnit` (`:1062-1070`), `specialtyProgrammeDeliverySlots`
  (`:1073-1081`), `specialtyProgrammeRecurring` (`:1084-1092`),
  `specialtyShortfallCents` (`:1100-1117`), `isApprovedSeedSku`
  (`:582-594`), `seedSkuGateMet` (`:619-633`).

The table is engine-owned, not a copy of a JSON catalog row, so there is no
second source that can drift.

## What is broken or missing

- **The document list is only enforced as a set of strings.** `terms.documents`
  drives gate activation (`specialty-contracts.ts:1204-1205`) and the contract
  presence check (`markets-specialty.ts:1022-1038`), but several listed
  documents have no gate at all: `moisture_record`, `test_weight_record`,
  `grade_certificate`, `malting_spec`, `oil_spec`, `oil_quality_spec`,
  `cure_holding_log`, `cool_holding_log`, `hand_harvest_labour_record`,
  `moisture_certificate`, `delivery_slot`, `variety_record` (variety is the one
  implemented). A programme promises a check that does not exist.
- **Premium is a per-programme constant, not a catalog quote.** `premiumCentsPerBu`
  is hard-coded in the engine table (`:681,707,733,757,778,804,831,860,879,901,929,957,984,1014`)
  with no catalog row or calibration band behind it, so the "catalog terms"
  are engine constants marked provisional only in prose.
- **Crop scope is partial.** Only `food_grade_dry_bean` (`:817`) and the
  florist programme (`:1031`) declare `allowedCropIds`; every other programme
  accepts any contracted crop unless other gates (unit, grade) catch it.

## How to fix

1. Add one gate per listed document (or remove the document from the list):
   e.g. `moistureMet`, `testWeightMet`, `gradeCertificateMet`, `oilSpecMet`.
2. Move premium values into a catalog file (or the provisional register) with
   calibration bands, and read them through one resolver.
3. Declare `allowedCropIds` for every programme.
