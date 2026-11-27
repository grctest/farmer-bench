# Stage 6 — Honey impact (hive-siting hazards)

**Intent.** Do lethal siting hazards reduce colony strength, honey gain and saleable honey?

**Source-verified chain.** `bees.ts:1103-1123` scales `nectarFlow` and `forageWeather` by `(1 - sitingHazard)` inside `updateColony`; `:1150-1165` debits `siting.colonyHealthPerDay/4` and accumulates `herdHealthPerDay/4` to stung livestock; `:1338-1344` discounts `valueCents` by `(1 - sitingHazard)`; `:785-793` emits a siting notice. `sitingHazard` comes from `assessHiveSiting` (stock 0.25, water 0.2, sprayer 0.15×proximity). Harvest (`registry-apiary-harvest.ts:120-124`) sums only honey still in supers, so reduced nectar directly reduces harvested pounds and cash.

**Verdict:** siting hazards reach colony health, honey production, hive NAV and notices — not cosmetic. No finding at this stage beyond the stale-seam issue in stage 4.
