# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

No findings.

The five behaviours the prompt targets were traced to live, state-derived code
and all hold:

1. Bloom breach is derived from persisted spray work orders, not a caller
   label (`src/farmbench/engine/apiary-gates.ts:144-175`), and is recorded on
   the settled contract (`src/farmbench/engine/bees.ts:1683-1715`).
2. The booking fee share is the documented 25% (`apiary-booking-fee.ts:1-2`),
   shared by deposit, settlement and the invariant.
3. `pollinationFactor` depends on real hive coverage, not a contract flag
   (`bees.ts:690-715`).
4. Storage conditions downgrade honey (`apiary-quality.ts:339-392`) and the
   downgrade reaches the harvest lot (`registry-apiary-harvest.ts:271-285`).
5. Settlement payable is capped by the engine quote (`market-sale-paths.ts:674-689`),
   so a premium cannot survive a breach and downgrade.

Non-finding observation: a bloom-spray breach with zero delivered colonies
records `bloomSpray` but does not further dock the 25% booking share. This is
the documented intent ([[livestock#Apiary#Pollination booking-fee fallback]],
`lat.md/livestock.md:67-73`), not a gap.

## Summary

Critical 0 · High 0 · Medium 0 · Low 0.
