# Stage 5 — Structure entry

Question: does damaged structure reduce energy capacity?

## What works

- **source-verified** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
  appends a structure `{id: site.id, name: '<tech> energy installation', capacity: acres,
  condition: 100, resaleValueCents: capital × DIVERSIFIED_RESALE_SHARE}` and writes the field
  `energyUse` seam.
- **source-verified** `settleEnergyContracts` looks the structure up by site id
  (`structureById.get(site.id)`) and multiplies generated kWh by
  `energyCapacityFactor(structure?.condition ?? 100)`, so a storm-damaged installation
  produces less and earns less (above the contracted floor).

## Gaps

- The derate is linear to zero at condition 0, but the contracted floor (40%) still pays
  when condition is zero, so a destroyed panel array keeps collecting part of the contract.
- Structure damage and capacity derate agree on `condition`, but the site record does not
  cache a `conditionFactor`; each settlement re-reads structures by id, which is fine but
  means an id mismatch (renamed structure) silently falls back to 100.

## Fix

- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`: when the site
  structure is missing, treat condition as 0 (or refuse) instead of defaulting to 100.
