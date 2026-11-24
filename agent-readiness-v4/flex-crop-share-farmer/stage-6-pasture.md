# Stage 6 — Pasture (v4)

**Fixed since v3 (F7).** `lease_pasture` now binds an existing `fieldId` or materializes a new pasture field with `pastureAcres`/`forageKgHa`, adds a leased parcel, and records `basis`, `animalUnitMonths` and `rateCentsPerAum` on the agreement (`src/farmbench/tools/registry/leases.ts:564-655`). Probe: a per-AUM lease returned `OK`, `pastureFieldId:'F-002'`, two installments. Rent still settles via `payableLeaseInstallmentCents`.

**Residual.** When no `fieldId` is supplied, the returned agreement's `parcelId` is the empty string (the empty `stringArgAny` result short-circuits the `?? 'GRAZING-…'` fallback at `:579-582`); the state parcel carries the same blank key. Cosmetic but worth normalizing.

**Fix.** Coerce empty `parcelId` to the generated `GRAZING-${leaseId}`; see `findings-and-fixes.md#F7`.
