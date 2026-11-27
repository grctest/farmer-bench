# Stage 4 — Domain growth

Persona step: confirm livestock, bee, machinery and land domains/capabilities appear after the pivot.

## Source-verified

`activeDomains` (`active-domains.ts#activeDomains:11-35`) derives:
- `livestock` from `state.livestock.length > 0`,
- `apiary` and `bees` together from `state.apiary.length > 0`,
- `machinery` from `state.machinery.machines.length > 0`,
- `storage` from `state.structures.length > 0`,
- `manure` from a filed MMP, `aquaculture` from pond count.

There is **no `land` domain** and no `farm` capability entry. `domainCapabilityMap` (49–107) lists seven entries: livestock, apiary, machinery, storage, manure, aquaculture, extendedSystems — it has no `bees`, `farm` or `land` row. `assertDomainCapabilities` (110–118) is the only consumer of that map (plus observation alerts), and it only fails `enabled && !present`.

## Runtime probe (seed 1)

Before pivot: `[farm, livestock, machinery, storage]`. After the three successful purchases: `[farm, livestock, apiary, bees, machinery, storage]`. `domainCapabilityMap` after pivot showed `apiary enabled:true present:true`, `machinery enabled:true present:true`, `storage enabled:true present:true`, but no `bees` row. `buy_land` failed for funds, so no land outcome was observable; even on success, `activeDomains` would be unchanged because land is not a domain.

## What works / what is broken

- **Works**: livestock, apiary/bees and machinery domains are genuinely derived from the new state; observation reflects them (`buildObservation:2441`).
- **Broken**: (1) the prompt's "land grows a domain" expectation cannot be met — land is inside the always-on `farm` domain; (2) `bees` is activated as a string but has no capability entry, so live validation cannot check a bee-specific seam; (3) `domainCapabilityMap` includes `extendedSystems`, which is not an enterprise domain.
- **Fix**: add explicit `bees` and `farm` entries to `domainCapabilityMap` (`active-domains.ts#domainCapabilityMap`) with presence checks on `state.apiary` and core fields; if a land capability is required, add a `land` domain keyed on `state.land.parcels.some(p => p.tenure === 'owned')` in `activeDomains` and a matching capability row. Otherwise correct the docs/persona to state that land purchase changes tenure, not the domain set.
