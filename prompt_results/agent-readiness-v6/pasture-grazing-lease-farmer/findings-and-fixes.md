# Findings and fixes

## PG-1 (prior F1) — Medium — Sequential pasture intake vs aggregate stocking density
- **Owner:** `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` (140-176), `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` (138).
- **Evidence (source-verified):** intake walks assigned fields in order and stops when `remainingKg <= 1e-9`, debiting only the fields it reached; density divides total animal units by all grazeable `pastureAcres`.
- **Impact:** adding a second low-forage field dilutes the overstock reading without feeding the herd - overstocking can be hidden, and the condition/mortality penalties are mispriced.
- **Fix:** compute density over the acres that actually contributed (or allocate demand proportionally across all assigned fields, as `allocateSequentialShares` does for reserves) so both paths use the same denominator.
- **Positive regression:** two assigned fields with 1 kg/ha each and a herd needing more than field A can supply → both fields are debited proportionally and density is unchanged by the second field.
- **Negative regression:** one field → identical intake and density to today.

## PG-2 (prior F2) — Low — `lease_pasture` hides clamps and overrides
- **Owner:** `src/farmbench/tools/registry/leases.ts` `lease_pasture` handler; `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`.
- **Evidence (source-verified):** caller rates are clamped and caller acres are replaced by the bound field's acres, yet `ignoredArgs` is empty.
- **Fix:** echo each clamped/ignored key with the applied value.
- **Positive regression:** an out-of-band rate appears in `ignoredArgs` with the applied rate.
- **Negative regression:** exact inputs echo nothing.

## PG-3 (prior F3) — Medium — Paddock cap with no removal path
- **Owner:** `src/farmbench/engine/housing.ts#establishPaddock` (cap check at ~549: `paddocks.length >= 64` → `RECORD_CAP_EXCEEDED`), `src/farmbench/tools/registry/housing.ts#establish_paddock` (1155).
- **Evidence (source-verified):** the 65th paddock is refused, and no `remove_paddock`/`retire_paddock` action exists anywhere in `src/` (the only related action is establish).
- **Impact:** one paddock per site is permanent; a long season or an experimental agent can exhaust the cap and lose rotation options.
- **Fix:** add a `remove_paddock` action gated on the paddock being empty and unassigned (with its records archived), or raise/derive the cap from acreage.
- **Positive regression:** establishing 64 paddocks, removing an empty one, then establishing a 65th works.
- **Negative regression:** removing an occupied paddock is refused.

## Confirmed at current owner
- `manureHandlingEconomics` is in `src/farmbench/engine/grazing.ts:817` (not `housing-grazing.ts`).
