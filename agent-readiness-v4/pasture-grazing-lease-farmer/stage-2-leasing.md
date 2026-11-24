# Stage 2 — Leasing (v4)

**Fixed since v3 (PG-1).** Per-acre and per-AUM leases now price correctly (`src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents:170`) and **materialize a real grazing asset**: `lease_pasture` accepts `fieldId`/`leaseId`, records `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`, binds or creates a field with `pastureAcres`/`forageKgHa`, adds a leased parcel, and keeps two dated installments (`src/farmbench/tools/registry/leases.ts:564-655`). Probe confirmed per-AUM `500,000c`, `PASTURE-2`, `F-002`. `payableLeaseInstallmentCents` settles grazing rent (`src/farmbench/engine/lease-engine.ts:250-270`). Schema keys are all expressible (PG-11 fixed).

**Residual.** An unbound AUM lease records a blank `parcelId` string rather than the generated `GRAZING-${leaseId}` (`leases.ts:579-582`). Cosmetic.

**Fix.** Normalize empty `parcelId`; see `findings-and-fixes.md#PG-1`.
