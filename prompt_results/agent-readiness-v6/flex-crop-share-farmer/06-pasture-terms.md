# Stage 6 - Pasture terms

Source-only: no probe. Claims **source-verified**.

Symbols: `lease_pasture` (`leases.ts:1331`), `grazingLeaseCents` (`parcel-transfers.ts`), `clampGrazingRatePerAumCents`/`clampAnimalUnitMonths` (`lease-engine.ts`), `GRAZING_ACRES_PER_AUM` (1), `validatePastureAssignment` (`grazing.ts`).

| Check | Source-verified behaviour |
| --- | --- |
| Mutual exclusivity | Supplying both acres+per-acre rate and AUM+per-AUM rate makes `grazingLeaseCents` throw; the handler maps it to `VALIDATION_ERROR` "price by acres or by AUM, not both". |
| AUM-to-acre | `GRAZING_ACRES_PER_AUM = 1`; AUM is clamped to the bound field's capacity and converted to acres.
| Rate authority | Caller per-acre/per-AUM rates are clamped to the published Story County bands (not trusted raw); an out-of-band value returns a generic `VALIDATION_ERROR` with no echoed clamped value.
| Field binding | Optional `fieldId`: acres cannot exceed the field (`CAPACITY_EXCEEDED`); `validatePastureAssignment` gates the assignment; the field is stamped `pastureAcres`/`forageKgHa` (capped at `PASTURE_FORAGE_CEILING_KG_HA`). Without a field, a new loam field and parcel are materialized.
| Lease basis | `structure: 'grazing'`, `basis: per_acre|per_aum`, `animalUnitMonths`/`rateCentsPerAum` persisted; ordinary installments are payable (grazing is not excluded by `payableLeaseInstallmentCents`).
| Later rent settlement | Day 1/215 `leaseRentNight` posts the installments (so FL-1 applies to mid-year pasture leases too).
| Ignored args | `ignoredArgs` is always empty: caller acres superseded by the bound field and clamped rates are discarded without an echo (FL-6, Low).

Evidence matrix: Exposed pass (generated schema has acres, rate keys, AUM keys, fieldId), Reachable pass, Executed pass, Effective pass, Observable partial (clamped rate not echoed), Settled pass, Repeatable pass.

Stage verdict: **partially functional**.
