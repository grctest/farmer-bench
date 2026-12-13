# Stage 2 - Leasing

Source-only: no probe. Claims **source-verified**.

Tool: `lease_pasture` (`src/farmbench/tools/registry/leases.ts:1331`, leases domain, `M/A/E`, generated schema).

| Check | Source-verified behaviour |
| --- | --- |
| Mutual exclusivity | Both acre-rate and AUM-rate forms supplied -> `grazingLeaseCents` throws and the handler returns `VALIDATION_ERROR` "price by acres or by AUM, not both". |
| AUM conversion | `GRAZING_ACRES_PER_AUM = 1`; `clampAnimalUnitMonths` bounds AUM by the bound field's acres; AUM converts to acres for the quote. |
| Rate authority | `clampLeaseRentPerAcreCents` / `clampGrazingRatePerAumCents` bound caller rates to the published Story County bands. |
| Field/parcel materialization | Optional `fieldId`: the field is stamped `pastureAcres`/`forageKgHa`; a parcel row is added if absent; without a field a new loam field and a `GRAZING-<lease>` parcel are created. |
| Partial acres | **Bug**: when `fieldId` is bound, `const acres = boundField.acres` and `pastureAcres: Math.min(field.acres, acres)` assign the **whole field** to pasture even when the caller asked for fewer acres (PG-4). |
| Lease basis | `structure: 'grazing'`, `basis: 'per_acre'|'per_aum'`, `animalUnitMonths`/`rateCentsPerAum` persisted; ordinary installments are payable. |
| Rent schedule | Annual rent split into day-1/day-215 installments (`payableLeaseInstallmentCents` does not exclude grazing). A mid-year lease misses elapsed installments (shared with the flex-lease audit, FL-1). |
| Duplicate behavior | `leaseIdentityConflict` refuses duplicate lease id, an active lease on the same parcel, or the same pasture field. |
| Ignored args | Always `[]`; discarded caller acres and clamped rates are not echoed (PG-2). |

Evidence matrix: Exposed pass (schema has acres, rate and AUM keys), Reachable pass, Executed pass, Effective pass, Observable partial, Settled pass, Repeatable pass.

Stage verdict: **partially functional**.
