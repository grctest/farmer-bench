# Stage 6 — Pasture (per-acre and per-AUM grazing leases)

## Intended behavior

The persona can also lease pasture, priced either by the acre or by animal-unit-months (AUM), and that leased ground should become usable grazing capacity. `lat.md/land-water#Leases` names `grazingLeaseCents` and `lease_pasture` as the per-acre/per-AUM contract path, and `lat.md/land-water#Farm utilities`/`grazing` imply failed fences or gates block pasture assignment. `lat.md/tool-catalog#Field and animals` covers the pasture tools.

## What works now

- `grazingLeaseCents` enforces exactly one pricing basis and validates positive quantity/rate (`src/farmbench/engine/parcel-transfers.ts:121-158`); requesting both bases throws, and the tool maps that to `VALIDATION_ERROR` (`src/farmbench/tools/registry/leases.ts:428-456`).
- Both bases persist a real, positive rent agreement: seed 1 `lease_pasture {acres:50, rateCentsPerAcre:4000}` → 200,000¢ and `{animalUnitMonths:100, rateCentsPerAum:5000}` → 500,000¢, each with `[half,half]` installments and `structure:'grazing'` (P8). `createLeaseAgreement`'s `annualRentCents` override is what keeps the AUM product intact (`src/farmbench/engine/lease-engine.ts:54-66`, `:126`).
- Grazing rent is charged by the same Night path as fixed rent: `payableLeaseInstallmentCents` treats `'grazing'` as a cash-paying structure (`lease-engine.ts:216-226`), so a positive grazing lease contributes real ledger postings, and zero-rent attempts are rejected before they can crash Night (F1 fixed).
- Grazing rent is included in tenant NAV's unpaid-rent liability (`src/farmbench/engine/scoring.ts:591-615`; the NAV skip applies only to `flex`/`crop_share`).

## What is broken / missing now

1. **Grazing leases charge rent but create no grazing asset (F7, Medium).** The `lease_pasture` handler only appends a `LeaseAgreement` to `state.leases` (`src/farmbench/tools/registry/leases.ts:466-480`); unlike `create_lease` (`:138-170`), it adds no parcel and no field, and it never binds a `parcelId` or `fieldId`. Seed 1 confirmed parcels/fields unchanged after both leases (P8). The `animalUnitMonths` argument exists only to price rent; it never becomes herd grazing capacity on any field.
2. **The complement tool cannot close the gap alone.** `manage_pasture {action:'assign'}` sets `pastureAcres` on an **existing** field and checks fences/gates and standing crops (`src/farmbench/tools/registry/field-work.ts:1037-1084`), but it has no knowledge of a pasture lease and requires the field to exist. An AUM lease with no parcel therefore has nothing to assign; an agent must separately create a crop lease to get a field, which defeats the "lease pasture by AUM" contract.
3. **Renewal of a grazing lease has the same `parcelId` dead end as other created agreements.** `lease_pasture` omits `parcelId`, so `renewLeasesOnNoticeDay` skips it without a notice (`lease-engine.ts:1033-1037`), and a renewed grazing lease would push its notice day to 550 (F6).
4. **No per-AUM capacity accounting.** `grazingLeaseCents` returns a single annual rent number; there is no state field recording the purchased AUM, so stocking-rate or forage-balance checks cannot see what was bought.

## Exact fixes

- **F7:** in `lease_pasture`, accept a `parcelId`/`fieldId` (or materialize a pasture field as `create_lease` does) and record the AUM/acres on the agreement or a grazing-assignment record; set `parcelId` so the renewal reader can process it. Add a seed-1 probe asserting a pasture field/assignment exists after an AUM lease and that `manage_pasture {action:'status'}` reports the leased acres.
- Record `animalUnitMonths` on the lease record so `manage_pasture` and the livestock grazing tick can consume purchased AUM capacity instead of treating it as a price-only argument.
- Apply F6's in-season notice-day clamp to grazing leases as well.
- Keep the `grazingLeaseCents` one-basis validation and the positive-rent check; they are the reason zero-rent grazing no longer crashes Night.
