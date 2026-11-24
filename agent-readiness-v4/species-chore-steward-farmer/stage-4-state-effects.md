# Stage 4 — State effects (v4)

**Intended behavior (lat.md).** Chore state (litter condition, brooder temperature, egg units, check stamps) should decay and feed health/product outcomes (`lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail`).

**Works now.** `performSpeciesChore` writes `litterConditionPct` up by 20 (`species-husbandry.ts:120-127`), `brooderTempC` (`:113-119`), egg units (`:134-138`), check stamps and `healthDelta` (`:149-161`); `get_species_status` surfaces them.

**Broken / missing (SC-02/04).** None of these fields has a decay or a downstream consumer: litter is only range-checked in `invariants-extra.ts`, brooder has no reader, and hoof/parasite/walk stamps are read only by alerts. There is no species-chore step in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. Chores never call `recordCareTask`, so a chore-kept herd with no feed/water still starves — the seed-1 probe's `get_herd_status` showed `care.reasons: ["feed_reserve_empty","water_reserve_empty"]` despite chores being performed.

**Exact fixes.** Add `advanceSpeciesChoresNight` with litter decay and stamp expiry, call it from `runNightDomainPasses`, feed low litter into health, and stamp the care ledger from relevant chores.
