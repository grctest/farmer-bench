# Stage 2 — Leasing (81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `lease_pasture` (`leases.ts:1163-1367`), REQUIRED acres|AUM + rate groups (`registry.ts:308-316`); aliases `rate_cents_per_acre`, `animal_unit_months`, `rate_cents_per_aum`, `fieldId/field_id` read in handler (`:1174-1203`) |
| Registration | order 29.3, one entry |
| Handler | rates clamped to Story County bands (`:1188-1195`); per-AUM: `boundedAum=clampAnimalUnitMonths(rawAum, max(quotedAcres,boundField.acres))` (`:1220-1239`, 1 acre/AUM `lease-engine.ts:92`); rent `grazingLeaseCents` exactly-one-basis (`parcel-transfers.ts:228-259`) — supplying both bases ⇒ VALIDATION_ERROR (caught `:1262-1270`) ✔ |
| Mutation | `createLeaseAgreement` structure=grazing, basis, pastureFieldId (`:1286-1304`); bound field → `pastureAcres=min(field.acres,acres)`, forage default 1500 (`:1305-1313`); unbound → materialized field (forageKgHa 1500) + parcel if new (`:1314-1347`) |
| Night caller | grazing payable in `leaseRentNight` day1/215 (`obligations-night.ts:344-345`, payable excludes only flex/crop_share) |
| State/invariants | **no duplicate leaseId/parcel/pastureField guard** — second lease on same bound field or same parcelId violates uniqueness asserts next tick (`invariants.ts:1315-1328`) — Critical shared with prompt 80 F-LEASE-1. Bound-field mismatch: agreement acres = bound field acres (`leases.ts:1240`) but per-acre rent uses caller rawAcres (`:1251`) |
| Observation | returns lease+fieldId+pastureAcres — with `ignoredArgs` **always listing honored** rateCentsPerAcre/rateCentsPerAum/animalUnitMonths when supplied (`:1180-1184`, prompt F2 ✔ confirmed) |
| Ledger/NAV | rent installments; NAV contracted rent includes grazing (`scoring.ts:1245-1267`) |
| File:symbol | `tools/registry/leases.ts#lease_pasture`; `engine/parcel-transfers.ts#grazingLeaseCents`; `engine/lease-engine.ts#createLeaseAgreement` |
| Verdict | Partially functional: conversion + materialization + rent schedule work in source; duplicate-id brick, ignoredArgs lie, and bound-field acres mismatch are defects (findings F-GRAZE-4/5). |

Note: leased field is a **field**, not a paddock — `state.paddocks` rotation tools (stage 3) never see it. The two pasture systems (field-pasture vs paddock) are disjoint in source.
