# Stage 6 — Calving (v4, seed 1)

**Works (F-05 still fixed).** Gestation from an assisted `bred` state advances to live births: `src/farmbench/engine/livestock-breeding.ts#advanceGestation/#advanceHerdGestation:57-75,229-268` calve a bred herd and add litter head, called from `src/farmbench/engine/livestock-tick.ts:338`. Births now also seed a colostrum reserve and handle dystocia calf loss (`livestock-tick.ts:1198-1214`), which complements this chain. `BREEDING_WINDOWS` (`livestock-breeding.ts:32-37`) still define the age floor that AR-01's fix makes reachable.

**Still-open (AR-07).** `src/farmbench/engine/livestock-genetics.ts#selectMatings:154`/`#inbreedingCoefficient:193` are live only for `mating_plan`/`get_genetics`; `pedigreeInbreedingPct` (`livestock-cohorts.ts:881`) has no live caller; newborn inbreeding is hardcoded `0` (`:1149`); ET carries no EPD. Assisted calves do not inherit genetics from sire/donor.

**Agent impact.** Calving is reachable and now connected to the neonatal chain, but the genetics edge of the persona remains disconnected. Source-verified, runtime not re-probed.
