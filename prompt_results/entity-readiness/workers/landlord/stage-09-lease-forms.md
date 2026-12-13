# Stage 9 - Specific duties: lease forms

Stage verdict: **Partially functional**.

Four structure names are selectable and the settlement helper distinguishes fixed, flex and crop-share. Through the public `create_lease` tool the differences are not persisted: grazing is fixed rent on a crop field and crop-share has no stored share.

## Trace

| Form | Evidence (source-verified) |
|---|---|
| Selectable | `LEASE_STRUCTURES = { fixed, flex, crop_share, grazing }` (registry/leases.ts:142-147), validated (466-472). |
| Settlement helper | [[src/farmbench/engine/lease-engine.ts#leaseStructureSettlement]] (557-620): fixed and grazing both return the annual rent; flex scales with the commodity cycle or a revenue trigger; crop-share splits grain revenue and input cost.
| Fixed and grazing identical | Same branch (566-572). Grazing also has `GRAZING_RATE_PER_AUM_BAND_CENTS`, `clampAnimalUnitMonths` (94-145) and `pastureFieldId` on the agreement (236-300).
| What `create_lease` writes | `createLeaseAgreement({ leaseId, acres, annualRentCentsPerAcre, structure, parcelId, landlordId, source })` (registry/leases.ts:490-500) - no `animalUnitMonths`, `rateCentsPerAum` or `pastureFieldId`; it always materializes a **plantable field** (500-535).
| Crop-share share | Not a lease field at creation; `settleDueCropShare` uses the global `CROP_SHARE_FIFTY_FIFTY_PCT` (lease-engine.ts:1287-1310).

## Findings

- **LL-02 (Medium)** - grazing and crop-share forms do not carry their defining terms through the public lease path.
