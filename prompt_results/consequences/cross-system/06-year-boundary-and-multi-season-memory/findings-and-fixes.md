# Findings and fixes — year boundary and multi-season memory

## High

### F-06-01 — Herd-replacement breaks disease and quarantine carryover linkage (still open)

- Severity: High
- Location: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState.disease`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- Finding: Episode state and the sale gate persist across tick, phase and rollover, but the herd-replacement handler creates a new herd id with no verified writer migrating episode, quarantine-day or withdrawal stamps forward; a carried disease or withdrawal hold may not refuse after replacement.
- Fix: Migrate episode, quarantine and withdrawal stamps to the replacement id with retained history and absolute year/day ordinals and keep the sale gate reading the migrated truth, or require a veterinary-clearance gate as the only lawful break.
- Positive regression: carry disease into a replacement herd across day 365; assert migrated stamps refuse with quarantine/withdrawal code, single settlement and NAV.
- Negative regression: replace a healthy herd; assert no stamps migrate, sale allowed, and retry migrates nothing twice.

## Resolved since prior audit

- F-06-02 deep-compaction heal clamp — resolved. `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` with `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID` and `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ENABLING_TOOL` persists a clamped carryover, `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` re-emits it, and `src/farmbench/engine/yield.ts#soilMemoryYieldFactor` reads it into next-year stand.
- F-06-03 advisory vs persisted wording — resolved. `src/farmbench/engine/soil.ts#projectWeedSeedbank` is labeled advisory and writes nothing while `src/farmbench/engine/soil.ts#advanceWeedSeedbank` and `src/farmbench/engine/soil.ts#decayHerbicideCarryover` mutate persisted state, with `src/farmbench/engine/observe-alerts.ts#COMPACTION_PROJECTION_ID` separating projection labels.
- F-06-04 standing-reset reload path — resolved. `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `src/farmbench/engine/community.ts#adjustNeighbourStanding` and `src/farmbench/engine/community.ts#communityStandingMultiplier` persist standing, and `src/farmbench/engine/state/invariants-standing-reload.ts#buyerStandingKey` with `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` and `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` preserve it across reload.

## Verified as current (not findings)

- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/facade.ts#endPhase`, `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` order ticks without re-running, healing or deleting effects.
- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `src/farmbench/engine/perennial-blocks.ts#recordBlockYield`, `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`.
- `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState`.
- `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`.
- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout`, `src/farmbench/engine/state/nav.ts#navFor`.
