# Stage 2 — Domain activation

**Status: WORKS (bees caveat).** Concrete tools activate real domains on the live path.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/active-domains.ts#activeDomains` (11-35) activates `farm` always,
`livestock` on herd presence, `apiary`+`bees` on colonies, `machinery` on the machine
list, `storage` on structures, `manure` on a filed MMP, and `aquaculture` on pond count.
`hasDomain` (6-8) delegates to it. Seed-1 probe: `manage_bees {action:'establish'}`
returned `ok:true` and added `apiary`/`bees`; `buy_machine` added machinery (already
active at opening). *source-verified + runtime-probed.*

Caveat: `domainCapabilityMap:49-107` has no `bees` row, so an enabled `bees` domain is not
registered for live validation (stage 3).
