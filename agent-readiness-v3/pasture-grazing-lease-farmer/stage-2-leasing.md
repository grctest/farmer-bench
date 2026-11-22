# Stage 2 — Leasing: per-acre / per-AUM terms and payment schedules

## Intended behavior

A grass renter should be able to price pasture either by the acre or by the animal-unit-month, see the term and two-installment rent schedule, and have the lease deliver actual grazable acres. `lat.md/land-water.md#Leases` states: "Fixed, flex and 50/50 crop-share terms plus per-acre/per-AUM pasture and grazing leases are the only allowed contracts via ... `grazingLeaseCents` through ... `lease_pasture`." `lat.md/finance.md#Obligations, tax, and bankruptcy` and `lat.md/finance-night.md#Tax and obligations` say lease rent is an obligation that settles at Night.

## What works now (verified, seed 1)

- `grazingLeaseCents` (`src/farmbench/engine/parcel-transfers.ts:121-158`) computes rent on exactly one basis: per acre (`acres × rateCentsPerAcre`) or per AUM (`animalUnitMonths × rateCentsPerAum`); it rejects both/neither and non-positive inputs. This is the intended AUM math.
- The `lease_pasture` tool is registered in the `leases` domain, phase `M/A/E` (`src/farmbench/tools/registry/leases.ts:419-483`). It accepts both bases and snake_case aliases; `src/farmbench/tools/registry.ts:275-282` declares required alternatives `(acres | animalUnitMonths)`, `(rateCentsPerAcre | rateCentsPerAum)`, and `src/farmbench/tools/input-schema-fallbacks.json` lists every argument. PG-P2 confirms both calls dispatch and settle: 100 AUM × 5,000¢ = 500,000¢; 40 ac × 3,000¢ = 120,000¢.
- `createLeaseAgreement` (`src/farmbench/engine/lease-engine.ts:50-82`) builds a two-installment agreement (`splitLeaseRent`, `:90`) with the standard notice/renewal day 185 and `structure:'grazing'`.
- Rent is real and dated: `payableLeaseInstallmentCents` returns the grazing installment (only `flex`/`crop_share` return 0; `src/farmbench/engine/lease-engine.ts:216-226`); `leaseRentNight` posts a balanced `rent`/`cash` entry on days 1 and 215 (`src/farmbench/engine/finance/obligations-night.ts:278-328`). PG-P2/P1 show the grazing leases as real `lease_rent` payables and `get_lease_status` rows.
- Zero/negative rent is rejected rather than crashing Night (`src/farmbench/tools/registry/leases.ts:457`; `payableLeaseInstallmentCents` guards non-positive amounts).

## What is broken or missing now

1. **Rent buys no grass (PG-1, High).** `lease_pasture` passes no `parcelId` to `createLeaseAgreement` (`src/farmbench/tools/registry/leases.ts:464-474`); `createLeaseAgreement` only adds a `parcelId` when one is supplied (`src/farmbench/engine/lease-engine.ts:76`). PG-P2: parcels, fields and paddocks stayed at 1/1/0 after two grazing leases. The per-acre lease even records `acres:1` for an AUM lease (`leases.ts:464-465`), i.e. the acreage field no longer means what the rent was priced on.
2. **No grazing field/paddock materialisation.** The cropland sibling `create_lease` materialises a leased parcel and plantable field; `lease_pasture` does neither. The agent must separately own or lease a cropland field and call `manage_pasture action=assign` on it (PG-P4) to get biology. An AUM lease is therefore cosmetic except for its cost.
3. **AUM are not reconciled to the herd.** `animalUnitMonths` is used only to compute cents; no AUM entitlement is stored on the agreement, and no tool checks whether the herd's actual AU-months of demand match what was rented. The lease-to-stock link the persona depends on does not exist.
4. **No lease-to-pasture binding.** Even when `manage_pasture assign` creates pasture on a field, nothing records that the field discharges a grazing lease; the rent and the grass remain independent state.
5. **Schema residual (PG-11, Low).** Grazing-lease arguments are fully expressible and dispatch cleanly (verified); the sibling flex-trigger inputs (`triggerCents`/`bonusSharePct`) remain handler-valid but schema-rejected in `input-schema-fallbacks.json`, which is out of scope for grazer rent but shares the lease registration path.

## Exact fixes

- Extend `createLeaseAgreement` (`src/farmbench/engine/lease-engine.ts:50`) with optional `grazing` fields: `basis: 'acre'|'aum'`, `animalUnitMonths`, `rateCentsPerAum`, and optional `pastureFieldId`/`paddockIds`. Have `lease_pasture` (`src/farmbench/tools/registry/leases.ts:428`) accept `fieldId`/`parcelId` and pass it through.
- On `lease_pasture` settlement, either (a) materialise a grazing parcel + field with `pastureAcres` set from the per-acre input, or (b) bind the lease to an existing field and stamp `field.grazingLeaseId`. In both cases make `manage_pasture action=assign` recognise the lease's acres/AUM as the authorised grazing allowance.
- Store the priced AUM on the agreement (`animalUnitMonths`, `rateCentsPerAum`) so `get_lease_status` can show the herd-sized entitlement, and add a validator that warns when herd AU-months exceed the lease.
- For the AUM basis, stop defaulting `acres:1`; derive an indicative acreage from the herd/stocking config or omit the field and report `basis:'aum'` explicitly.
- Add regression coverage: `lease_pasture {animalUnitMonths, rateCentsPerAum}` must create a lease **and** an addressable grazing asset (field/paddock), and `leaseRentNight` must still post exactly two installments.
