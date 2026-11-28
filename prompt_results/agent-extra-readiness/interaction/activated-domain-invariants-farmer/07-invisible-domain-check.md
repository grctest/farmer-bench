# Stage 7 — Invisible-domain check

**Status: PARTIAL.** `bees` is stored but invisible to validators and capability reporting.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe after `manage_bees establish`: `activeDomains` contained `bees`, while
`domainCapabilityMap` returned only livestock, apiary, machinery, storage, manure,
aquaculture, extendedSystems — no `bees` and no `farm`. `assertStateInvariants` has no
bee-specific delegate. The domain is therefore present in state and in `Observation.domains`
but cannot be independently validated or attributed a night effect. *source-verified +
runtime-probed.*

Aquaculture ponds are validated inline under "expansion state", so a failure names the
wrong subsystem. **Fix:** add the two capability rows and two named validators (stages
3-4), plus a per-domain night-effect listing (stage 5).
