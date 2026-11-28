# Stage 4 — Domain growth

**Status: PARTIAL.** Concrete purchases grow most domains; `land` and `bees` rows missing.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/active-domains.ts#activeDomains` (11-35) pushes `livestock`,
`apiary`+`bees`, `machinery`, `storage`, `manure`, `aquaculture` from state presence; there
is no `land` domain and no owned-parcel key. `domainCapabilityMap` (49-107) registers seven
rows but no `bees` and no `farm`. `assertDomainCapabilities` (110-118) is the single
consumer, so a bee-specific seam cannot be validated.
Seed-1 probe after `manage_bees establish`: `activeDomains` contained `bees`, but the
published capability rows did not. *source-verified + runtime-probed.*

`lat.md/state-model.md#Active domains` promises `bees` activation and a capability map
that distinguishes absent from misconfigured state. (committed-artifact)
**Fix:** add a `bees` row (`present: Array.isArray(state.apiary)`) and a `farm` row
(`present: Array.isArray(state.fields) && state.fields.length>0`); either add a `land`
domain keyed on an owned parcel or amend the persona to say land purchase changes tenure
within `farm`.
