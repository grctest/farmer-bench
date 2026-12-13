# Consequence audit 06 — year boundary and multi-season memory

Audits whether consequences survive phase, crop-year and day-365 rollover rather than disappearing when the clock wraps: carried debt, disease, weed seedbank, compaction and soil legacy, perennial block state, receivables/liabilities and buyer standing.

## Scope

Continuity across boundaries is audited as a mechanism; individual enterprises are coupling paths. A carryover is complete only when the field is written once, read after rollover and settled or valued on the same truth. An advisory projection is not a persisted legacy, and a field that resets because nothing reads it across a year is a gap.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for every carryover claim; `realism_v1` where zone/grid history matters |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source for this audit.
- **committed-artifact** — non-test `lat.md/` or repo tree.
- **historical** — prior `prompt_results/` text (read from git history); probe ids only.
- **runtime-probed** — none. Runtime was **not re-probed**.

## Overall verdict

**Partially functional.**

Every listed carryover has a persisted field, a writer and a post-boundary reader: soil seedbank/carryover/compaction/deep compaction/field history, disease episodes and quarantine, perennial block age and yield history, stored-lot quality, payables/term loans/overdraft, receivables and standing, and the canonical snapshot/NAV basis. No audited legacy silently resets at day 365. The verdict is held below "Fully functional" by three Low findings: the deep-compaction carryover alert discloses a decayed factor that no writer applies while labelling it persisted settlement input, the herd disease countdown has no absolute until stamp, and an absent `NoticeState.yearIndex` is defaulted inconsistently by different readers.

## Technical-support result

- Clock/phase: [[src/farmbench/engine/tick.ts#runTick]], [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]], [[src/farmbench/engine/facade.ts#endPhase]], [[src/farmbench/engine/systems.ts#createStandardSystems]], `SEASON_HORIZON_DAYS`.
- Soil: [[src/farmbench/engine/state/field-state.ts#FieldState]], [[src/farmbench/engine/soil.ts#advanceWeedSeedbank]], [[src/farmbench/engine/soil.ts#decayHerbicideCarryover]], [[src/farmbench/engine/soil.ts#projectWeedSeedbank]], [[src/farmbench/engine/soil-grading.ts#compactionUplift]], [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]], [[src/farmbench/engine/soil-grading.ts#limeStalenessYieldFactor]], [[src/farmbench/engine/yield.ts#soilMemoryYieldFactor]].
- Disease: [[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]], [[src/farmbench/engine/state/herd-state.ts#HerdState]], [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]].
- Perennials: [[src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES]], [[src/farmbench/engine/perennial-blocks.ts#establishBlock]], [[src/farmbench/engine/perennial-blocks.ts#recordBlockYield]], [[src/farmbench/engine/perennial-blocks.ts#harvestBlock]], [[src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor]], [[src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts]].
- Rotation/lots: [[src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS]], [[src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor]], [[src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality]], [[src/farmbench/engine/state/storage-state.ts#InventoryLotState]].
- Money/standing: [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]], [[src/farmbench/engine/credit.ts#applyOverdraftDistress]], [[src/farmbench/engine/marketing-contracts.ts#settleDueCollections]], [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]], [[src/farmbench/engine/community.ts#adjustNeighbourStanding]].
- Settlement/replay: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]], [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]], [[src/farmbench/engine/scoring.ts#terminalSettlementPayout]], [[src/farmbench/engine/state/nav.ts#navFor]], [[src/farmbench/engine/state/nav.ts#terminalNavCents]].
- Observation: [[src/farmbench/engine/state/record-state.ts#NoticeState]], [[src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts]], [[src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts]], `COMPACTION_PROJECTION_ID`, [[src/farmbench/engine/observe-alerts.ts#daysUntilYearDay]], [[src/farmbench/engine/observe-alerts.ts#namedDeadlines]].

## Economic result

- Debt, receivables, fines and standing persist as state and price next-year terms; the terminal payout ([[src/farmbench/engine/scoring.ts#terminalSettlementPayout]]) and [[src/farmbench/engine/state/nav.ts#terminalNavCents]] use one basis.
- Ledger postings are balanced and once-keyed, and the invariant hub reconciles cash to the ledger across snapshots.
- The deep-compaction alert mismatch (F1) is advisory: NAV already reads the persisted field, so the disclosed decay is not priced.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout (committed-artifact).
- The 730-day continuation, seeds 2/3 and `realism_v1` history were reasoned from source; no replay was executed.
- No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.
- The older run in this folder was read from git history as historical evidence and replaced; its finding was re-verified in current source.
