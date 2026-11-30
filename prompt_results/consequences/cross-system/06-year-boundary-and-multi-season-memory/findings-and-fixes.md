# Findings and fixes — year boundary and multi-season memory

## Critical

None verified source-only.

## High

### F-06-01 — Herd-replacement breaks disease/quarantine carryover linkage

- Severity: High
- Finding: HealthEpisodeState, HerdState, and livestockSaleGate persist episode and gate across tick/phase/rollover (see gate files for full paths), but the herd-replacement handler creates a new herd id with no verified writer carrying episode, quarantine-day, or withdrawal stamps forward; a carried disease/withdrawal hold may not refuse after replacement.
- Fix: In the replacement handler, migrate episode/quarantine/withdrawal stamps to the replacement id with retained history and absolute year/day ordinals, and keep saleGateForHerd reading the migrated truth; or require a veterinary-clearance gate as the only lawful break.
- Positive regression: carry disease into a new herd across day 365; gate still refuses with QUARANTINE/WITHDRAWAL code; assert migrated stamps, single settlement, NAV.
- Negative regression: replace a healthy herd; no stamps migrate, sale allowed; no spurious block; retry migrates nothing twice.

## Medium

### F-06-02 — Deep-compaction heal clamp across rollover is thin

- Severity: Medium
- Finding: FieldState persists compaction, soil-grading compactionUplift and yield soilMemoryYieldFactor read it into next-year stand/grade (full paths in gate files), but the decay/heal rate across day 365 has a thin published clamp; an agent cannot tell whether deep compaction meaningfully persists or silently softens.
- Fix: Document and clamp deep-compaction decay per 365-day boundary in the soil-grading path with absolute ordinals, and surface the carried factor in observation with ids and enabling tool.
- Positive regression: compact wet ground late season; next-year stand/grade degrades by the clamped factor; assert compaction, factor, yield, NAV.
- Negative regression: avoid wet work; no compaction stamp, full stand; no spurious drag.

### F-06-03 — Advisory projection vs persisted mutation wording overlaps

- Severity: Medium
- Finding: soil projectWeedSeedbank is advisory and writes nothing, while advanceWeedSeedbank and decayHerbicideCarryover mutate persisted seedbank/carryover; observation wording does not always separate the two, risking an agent treating a projection as settled damage.
- Fix: Label advisory vs persisted outputs distinctly in buildObservation and noticeEnablingTool with separate ids.
- Positive regression: escape weeds; persisted seedbank mutates and advisory projects; assert both fields separately and next-year stand effect.
- Negative regression: clean field; no mutation, advisory near zero; no spurious penalty.

## Low

### F-06-04 — Standing-reset reload path relies on a thin reader

- Severity: Low
- Finding: buyer-standing buyerStandingKey, community adjustNeighbourStanding, and communityStandingMultiplier persist standing, but the reload/restart refusal relies on a single snapshot reader (snapshot-storage writeSnapshotImpl / parse row); documentation of the no-reset guarantee is thin.
- Fix: Add an explicit post-reload standing assertion in the validity path (validityReleaseReport) with a regression covering reload.
- Positive regression: default on buyer; reload; standing and terms still worsened; assert key, multiplier, price.
- Negative regression: good standing; reload keeps terms; no spurious penalty.

## Verified as current (not findings)

- tick runTick, CANONICAL_SYSTEM_ORDER, facade endPhase, systems createStandardSystems, and season SEASON_HORIZON_DAYS order ticks without re-running, healing, or deleting stored effects (full paths in gate files).
- perennial-blocks PERENNIAL_PROFILES, establishBlock, recordBlockYield, and perennialBlockFactor persist block age, care debt, and yield history.
- crop-quality ROTATION_INTERVAL_YEARS, refinedRotationQualityFactor, and advanceStoredCropQuality carry rotation and lot-grade memory.
- finance postUncoveredObligation, credit applyOverdraftDistress, ledger postLedgerEntry, scoring computeNav, terminalSettlementPayout, and nav navFor post debt once with no forgiveness at day 365.
