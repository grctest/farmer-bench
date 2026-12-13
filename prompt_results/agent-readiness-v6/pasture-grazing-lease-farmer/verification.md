# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced `lease_pasture`, `assign_pasture`, `manage_pasture`, `establish_paddock`, `move_herd`, `rotate_pasture`, `check_rotation`, `graze_paddock`, `fence_check`, `heat_paddock_water` and `get_lease_status` from their registry entries through handlers.
- Followed engine functions `grazingLeaseCents`, `createLeaseAgreement`, `grazing.ts#checkRotation`, `grazePaddock`, `restPaddockGrowth`, `advancePaddocksNight`, `recoverForageCeilingKgHa`, `PARASITE_DECAY_PER_REST_DAY`, `manureHandlingEconomics` (owner grazing.ts), `housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `pastureGrowthKgHa`, `grazingDaysAvailable`, `livestock-tick-helpers.ts#pastureIntake`, `livestock-tick.ts#advanceHerdForTick`, `livestock-reserves.ts#reserveCoverageDays`/`allocateSequentialShares`/`conditionDrift`, `housing.ts#validatePaddockState`/`establishPaddockResult`, `field-work.ts#fieldWorkToolEntries`, `obligations-night.ts#leaseRentNight`, `postLedgerEntry`, `scoreFarmRun`, `buildObservation` and `assertStateInvariants`.
- Re-derived PG-5 by reading the two rest writers (7 days on move, 1 day at Night); re-checked prior F1/F2/F3 at current owners.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for a future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
