# Verification

Source re-verification on 2026-12-28 against the current `src/farmbench/**` and `lat.md/` tree for `prompts/consequences/cross-system/06-year-boundary-and-multi-season-memory.md`.

**Non-re-probe statement.** No fixed-seed public-dispatcher probe, test, lint, typecheck, `lat check`, full check, or live provider was executed. Every runtime claim is therefore `source-verified` or explicitly marked unverified; there is no `runtime-probed` evidence in this report.

## Source symbol anchors

Occurrence counts are the identifier count across non-test `src/farmbench/**` for the most recent read (command: `rg -n <symbol> src/farmbench --glob '!**/*.test.ts'`).

| Anchor | File | Symbol | Exported | Occurrences | Notes |
|---|---|---|---|---|---|
| `engine/tick.ts#runTick` | yes | yes | yes | 7 files | single tick choke point |
| `engine/tick.ts#CANONICAL_SYSTEM_ORDER` | yes | yes | yes | 4 files | 16 fixed slots |
| `engine/facade.ts#endPhase` | yes | yes | yes | 8 files | calls `runTick`, bankrupt short-circuit |
| `engine/systems.ts#createStandardSystems` | yes | yes | yes | 4 files | no year-boundary hook |
| `season/manager.ts#SEASON_HORIZON_DAYS` | yes | yes | yes | 4 files | equals `DAYS_PER_CROP_YEAR` |
| `engine/state/field-state.ts#FieldState` | yes | yes | yes | 36 files | holds declared legacy fields |
| `engine/soil.ts#advanceWeedSeedbank` | yes | yes | yes | 7 files | per-tick, clamps 0..1 |
| `engine/soil.ts#decayHerbicideCarryover` | yes | yes | yes | 6 files | per-tick decay, clamps 0..1 |
| `engine/soil.ts#projectWeedSeedbank` | yes | yes | yes | 5 files | advisory only |
| `engine/soil-grading.ts#compactionUplift` | yes | yes | yes | 3 files | advisory projection + wet uplift |
| `engine/soil-grading.ts#deepCompactionCarryover` | yes | yes | yes | 2 files | only read by alert helper |
| `engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID` | yes | yes | yes | 2 files | alert id |
| `engine/soil-grading.ts#DEEP_COMPACTION_ENABLING_TOOL` | yes | yes | yes | 2 files | `get_soil_report` |
| `engine/soil-grading.ts#limeStalenessYieldFactor` | yes | yes | yes | 1 file | read by `soilGradingQualityFactor` |
| `engine/yield.ts#soilMemoryYieldFactor` | yes | yes | yes | 5 files | read by agronomy tick |
| `engine/state/foundation-seams.ts#HealthEpisodeState` | yes | yes | yes | 3 files | persisted episode |
| `engine/state/herd-state.ts#HerdState` | yes | yes | yes | 36 files | carries `disease` |
| `engine/care.ts#careStatus` | yes | yes | yes | 7 files | absolute-ordinal `daysSince` |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 6 files | single sale authority |
| `engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | yes | 5 files | bearing age + costs |
| `engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | 2 files | stamps `establishedYearIndex` |
| `engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | 2 files | appends year-tagged history |
| `engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | 2 files | reads persisted block |
| `engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | 2 files | reads stamp + care history |
| `engine/perennial-blocks.ts#perennialBlockAlerts` | yes | yes | yes | 3 files | overdue work |
| `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | yes | yes | yes | 3 files | published intervals |
| `engine/crop-quality.ts#refinedRotationQualityFactor` | yes | yes | yes | 3 files | 4-season history read |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 4 files | absolute ordinals |
| `engine/state/storage-state.ts#InventoryLotState` | yes | yes | yes | 40 files | storage quality seam |
| `engine/finance/obligations-night.ts#postUncoveredObligation` | yes | yes | yes | 3 files | per-source, per-year marker |
| `engine/finance/obligations-night.ts#upcomingObligationItems` | yes | yes | yes | 5 files | absolute-ordinal wall |
| `engine/credit.ts#applyOverdraftDistress` | yes | yes | yes | 2 files | per-year fee marker |
| `engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | 6 files | Night subsystem order is fixed hash order |
| `engine/marketing-contracts.ts#settleDueCollections` | yes | yes | yes | 1 file | evening sweep, absolute due ordinal |
| `engine/buyer-standing.ts#buyerStandingKey` | yes | yes | yes | 3 files | canonical standing key |
| `engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 7 files | bounded + timestamped |
| `engine/community.ts#communityStandingMultiplier` | yes | yes | yes | 5 files | priced terms |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 147 files | watermark + once key |
| `engine/ledger.ts#accountBalanceCents` | yes | yes | yes | 145 files | derived from ledger |
| `persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | yes | 2 files | canonical hash dedupe |
| `persistence/snapshot-storage.ts#parseSnapshotRow` | yes | yes | yes | 2 files | hash + invariants check |
| `engine/scoring.ts#computeNav` | yes | yes | yes | 15 files | holding mark |
| `engine/scoring.ts#forcedLiquidationNav` | yes | yes | yes | 5 files | forced mark |
| `engine/scoring.ts#terminalSettlementPayout` | yes | yes | yes | 3 files | forced-basis payout |
| `engine/state/nav.ts#navFor` | yes | yes | yes | 2 files | labelled basis |
| `engine/state/nav.ts#terminalNavCents` | yes | yes | yes | 16 files | uses `assessNavAcrossStates` |
| `engine/state/record-state.ts#NoticeState.yearIndex` | yes | yes | yes | 73 files | required by type |
| `engine/observe-alerts.ts#perennialPaybackAlerts` | yes | yes | yes | 3 files | advisory, `settlementInput: false` |
| `engine/observe-alerts.ts#deepCompactionCarryoverAlerts` | yes | yes | yes | 1 file | alert only, no state write |
| `engine/observe-alerts.ts#COMPACTION_PROJECTION_ID` | yes | yes | yes | 3 files | advisory namespace |
| `engine/observe-alerts.ts#daysUntilYearDay` | yes | yes | yes | 2 files | absolute-ordinal deadline math |
| `engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | 3 files | filters projection ids |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 10 files | single agent view |
| `engine/weather.ts#assertFrostHarvestGateParity` | yes | yes | yes | 1 file | **zero production caller (F-01)** |
| `engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 2 files | delegates to `frostHarvestGate` |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 files | clock + unique ids |
| `engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | yes | 3 files | Night sweep chain |
| `validity/gates.ts#validityReleaseReport` | yes | yes | yes | 11 files | release validity gate |

## Cited source files

All 33 files cited by the prompt exist: `buyer-standing.ts`, `care.ts`, `community.ts`, `credit.ts`, `crop-quality.ts`, `facade.ts`, `finance-system.ts`, `finance/lending-night.ts`, `finance/obligations-night.ts`, `ledger.ts`, `livestock-sale-gate.ts`, `marketing-contracts.ts`, `observe-alerts.ts`, `observe.ts`, `perennial-blocks.ts`, `scoring.ts`, `soil-grading.ts`, `soil.ts`, `state/field-state.ts`, `state/foundation-seams.ts`, `state/herd-state.ts`, `state/invariants.ts`, `state/nav.ts`, `state/record-state.ts`, `state/storage-state.ts`, `systems.ts`, `tick.ts`, `water-operations.ts`, `weather.ts`, `yield.ts`, `persistence/snapshot-storage.ts`, `season/manager.ts`, `validity/gates.ts`.

## Year-boundary mechanics checked in source

| Check | Result | Class |
|---|---|---|
| `advancePhase` rolls `day 365 night` → `yearIndex + 1`, `day 1`, `morning` without resetting state | verified at `engine/clock.ts#advancePhase` | source-verified |
| Systems see `completedClock` = pre-advance clock, so `day === 365 && phase === 'night'` handlers fire at the closing tick | verified at `engine/tick.ts#runTick` | source-verified |
| `runTick` runs the fixed set; no system is skipped at rollover | `CANONICAL_SYSTEM_ORDER` (16 slots) and `createStandardSystems` | source-verified |
| `endPhase` short-circuits bankrupt runs before ticking (no phantom boundary charge) | `engine/facade.ts#endPhase` | source-verified |
| `advanced.state` continues to a 730-day horizon when the session is created with a longer `horizonEndAbsoluteDay` (schema allows up to 3650) | `runner/dispatcher.ts#createSession`, `runner/results.ts` schema | source-verified (source path only; not run) |
| Weed seedbank is advanced every tick for every field (`days: 1/AGRONOMY_TICKS_PER_DAY`) and never reset at year wrap | `engine/agronomy.ts` (call at ~1513), `engine/soil.ts#advanceWeedSeedbank` | source-verified |
| Herbicide carryover decays every tick and never resets at year wrap | `engine/agronomy.ts` (~1525), `engine/soil.ts#decayHerbicideCarryover` | source-verified |
| Surface compaction decays only from wetness physics (night `*0.999` or `*1`) and is never cleared at year wrap | `engine/agronomy.ts` (~1612) | source-verified |
| `fieldHistory` is bounded to the last 4 seasons by year key and never cleared at day 1 | `engine/field-history.ts#withFieldHistory` | source-verified |
| Stored lot quality/shrink uses absolute `storedYearIndex*365 + storedDay` ordinals | `engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Herd quarantine uses absolute `quarantineUntilDay` ordinal and `herd.disease` persists | `tools/livestock/registry-livestock-sales.ts`, `engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Perennial block age, prune season, yield history and bearing gate persist | `engine/perennial-blocks.ts#perennialBlockFactor`, `#harvestBlock`, `#perennialBlockAlerts` | source-verified |
| Uncovered obligations/tax/rent carry per-year once keys; term loans and ledger persist | `engine/finance/obligations-night.ts#postUncoveredObligation`, `engine/finance/lending-night.ts#settlementSweepsNight` | source-verified |
| Receivables/collections settle by absolute ordinal and are only removed when posted | `engine/marketing-contracts.ts#settleDueCollections` | source-verified |
| Buyer standing key + blacklist persist; no automatic year reset | `engine/buyer-standing.ts#buyerStandingKey`, `#getBuyerStanding` | source-verified |
| Neighbour standing persists and is timestamped with `yearIndex`/`day` | `engine/community.ts#adjustNeighbourStanding` | source-verified |
| Snapshot persistence stores canonical state + hash and re-validates on parse | `persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` | source-verified |
| Terminal score and terminal payout use documented bases (holding vs forced) and cannot be silently mixed | `engine/scoring.ts#scoreFarmRun`, `#terminalSettlementPayout`, `engine/state/nav.ts#terminalNavCents` | source-verified |

## Boundary reset scan

Command shape: `rg -n "day === 1|day === 365|yearIndex" src/farmbench --glob '!**/*.test.ts'` plus review of each `day === 1` assignment. Every explicit `day === 1` mutation found is listed below.

| Location | Mutation | Verdict |
|---|---|---|
| `engine/property-tax.ts#applyPropertyTax` | re-accrues annual land tax, resets installments paid for the new year, guarded by `propertyTaxAccrualYearIndex` | intentional annual cycle; not a forgotten legacy |
| `engine/automation.ts` drainage night pass | annual maintenance charge and condition upkeep at day 1 | intentional annual cycle; condition rises, never erases history |
| `engine/finance/lending-night.ts#covenantsNight` | clears one-year `lender_consent:new_debt` and capex-funds flag at day 1 | documented LEND-09 one-year consent reset; debt itself is not reset |
| `engine/apiary-quality.ts#advanceHoneyStorage` | `days = input.day === 1 ? 1 : ...` | **silent reset of carried honey storage age (F-02)** |
| `engine/crop-completion.ts#advanceFieldCrop` | only regenerates flower cut cycle at day 365 night | intentional annual cut-cycle renewal |
| `engine/perennial-blocks.ts` / `engine/crop-completion.ts` | perennial expiry at day 365 night when stand life elapsed | documented lifecycle removal |
| `engine/finance-system.ts` | patronage settles at day 365 night | intentional one-shot year-end settlement |

No other code path was found that clears `weedSeedbank`, `herbicideCarryover`, `compaction`, `deepCompaction`, `rootingDepthCm`, `residueKgHa`, `fieldHistory`, `perennialBlock`, `herd.disease`, `quarantineUntilDay`, `field.lime`, `plantBack*`, or buyer/neighbourstanding at the year wrap.

## Replay / snapshot assertions (source-derived)

1. `writeSnapshotImpl` serializes canonical state and stores its raw SHA-256; an identical tick+hash reuses the existing row instead of appending a duplicate (`persistence/snapshot-storage.ts`).
2. `parseSnapshotRow` recomputes the hash, rejects a missing/mismatched hash, and re-runs `assertStateInvariants` (including `assertClock`, which requires `clockAtTick(ticks)` to equal `{yearIndex, day, phase}`).
3. Replayed ledger/event rows are content-addressed; re-committing a run converges rather than duplicating (`persistence/run-store.ts` + `lat.md/persistence.md`).
4. Idempotent settlement keys: `postLedgerEntry` rejects closed-period posting and returns the ledger unchanged when a `onceKey` already exists; `postOnceKeyedLedgerEntry` reports `posted: false` on retry.
5. `scoreFarmRun` uses a single NAV fold per basis and resolves bankruptcy authoritatively; `navFor` labels basis; `terminalNavCents` uses `assessNavAcrossStates`; `terminalSettlementPayout` is explicitly the forced-liquidation basis. This is a deliberate basis difference (`completed` → holding vs liquidation → forced), not a mismatch bug.

## Explicit statements about what was not verified

- No 730-day run at seed 1 (or seeds 2/3) was executed, so runtime determinism over two crop years is **unverified**.
- No dispatcher probe invoked `end_phase`, `advance_one_day`, `sell_spot`, `settle_elevator`, `sell_direct`, `manage_livestock`, `prune_perennial_block`, `harvest_perennial_block`, `start_work_order`, `repay_term_loan`, `close_period`, or `get_observation`.
- No numeric next-year yield loss, grade loss, buyer-term delta, payable wall delta, NAV delta, or terminal payout was measured.
- The 365-day default horizon is the scored default (`SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR`); multi-year continuation is supported by the runner (`horizonEndAbsoluteDay` and result schema max 3650) but was not exercised here.
