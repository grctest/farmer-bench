# Findings and fixes — honey bees

All findings are source-derived. None was runtime-probed.

## BE-03 — Medium — no apiary fire or syrup/treatment spill mutation (still open)

- **Severity:** Medium
- **Finding:** `src/farmbench/engine/bees.ts#createApiarySystem` reads `wildfire_smoke` into a smoke index, so smoke taint and forage suppression are live, but no writer ties an apiary/structure fire or a syrup/treatment/chemical spill to colony health/population, yard state, honey lots, or liability.
- **Fix:** Add a seeded apiary incident handler mutating the affected colonies and honey lots, posting bounded cleanup/liability via `src/farmbench/engine/ledger.ts#postLedgerEntry`, and publishing an `enablingTool` in `src/farmbench/engine/bees.ts#apiaryAlerts`.
- **Positive regression:** Paid containment/cleanup limits colony and honey loss and posts once.
- **Negative regression:** An unmitigated apiary fire or treatment spill produces real colony loss and taint that persist; no phantom extraction or free cleanup appears.

## Resolved since prior audit

- **BE-01 (was High) — resolved:** Live hive-resale and dead-colony disposal paths now exist. `src/farmbench/engine/bees.ts#sellHiveColony` sells a live colony at health-scaled book with `NO_LIVE_COLONY` and `COLONY_DISTRESSED` refusals, and `src/farmbench/engine/bees.ts#disposeColony` writes off a dead colony through a single distressed posting; both retire the id while retaining `apiaryColonyHighWater`, wired through `manage_bees action=dispose_colony/sell_hive` in `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`.
- **BE-02 (was Low) — resolved:** `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` now has a live caller. `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` imports it and publishes the projection in the colony readout, so the helper and `get_apiary_quality` agree on grade, split readiness, and winter risk.

## Verified as current (not findings)

- Catalog identity: `bees` (apiary, sugar-syrup feed, `honey_extracted` and `pollination` products, cap 30); `buy_livestock` rejects bees with `USE_APIARY_TOOL`.
- `src/farmbench/engine/apiary-gates.ts#allocateColonyId` and `#withColonyHighWater` allocate monotonic `B-<n>` ids preventing reuse.
- `src/farmbench/engine/bees.ts#updateColony` applies `MITE_HEALTH_DEBIT_PER_TICK` (0.5) only above `src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` (0.5), recovers +1 at/below, clamps mite to 1 and health to 0.
- `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`, dearth grace 28 ticks, 0.25 health per tick, queen failure and queenless loss, and 25-day requeen recovery live on the Night path.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` settles winter deficit, starvation, smoke taint, and honey storage.
- `src/farmbench/engine/apiary-gates.ts#splitGate` (queenright, 10000 population, 50 health, no withdrawal, 5 kg syrup, season) and `#APIARY_CHORE_PHASE_CAP` (8).
- `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` derives breach from applied work orders; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` (0.25) validated by the livestock invariant.
- `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#honeyGradeFromHiveState`, `#driftExposureForPlacement`, `#assessHiveSiting`, `#geographyForageFactor`, `#bloomBonusForField`, `#harvestCapacity`, `#buyerStanding`, `#buyerChannelGate`, `#beekeeperFallout` all state-derived and live.
- `src/farmbench/engine/bees.ts#resolveHoneyOversupply`, `#HONEY_OVERSUPPLY_DISCOUNT_SHARE` (0.25), `#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` (3).
- Settlement single-path: `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Year rollover clears no colony, high-water mark, contract, standing, grade, or ledger in the audited chain.
