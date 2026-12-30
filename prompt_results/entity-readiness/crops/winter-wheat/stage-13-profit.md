# Stage 13 — Profit, invariants and repeatability

## What the source does (source-only reconciliation)

- **Establishment costs (year 1)**: seed at the catalog rate (1,350,000 seeds/ac
  × 1¢ = $13,500/ac, WW-02), 90 lb/ac N split, P/K, lime, the Feekes-timed
  fungicide, 308 L/ha planting operations and machinery fuel are charged through
  the normal work-order / ledger path (`postLedgerEntry` double-entry,
  `crop-operations.ts` handlers).
- **Revenue (year 2)**: `harvestToInventory` mints the graded lot from persisted
  stand truth; `settledLotPriceCents` settles at the engine quote (600¢/bu spot
  reference); the contract fallback is 0.8× without a signed buyer; straw mints
  a separate `straw-bedding` lot. Cash and receivables move via `postLedgerEntry`.
- **NAV / scoring**: `scoring.ts#scoreFarmRun` marks inventory lots (including
  stored grain and straw) into the end-of-year NAV, keeping the normalized
  score basis; `state/invariants.ts#assertStateInvariants` guards state before
  scoring.
- **Across the Day-365 save**: because the only valid harvest is at absolute
  551–566, a 365-day run ends before revenue and carries the autumn costs with
  an unrealized winter-wheat stand whose value is not settled until year 2. A
  730-day run carries the stand across the save boundary, and the autumn costs
  land in year 1 while the harvest revenue lands in year 2.
- **Repeatability / guards**: `field-history.ts#rotationAcceptance` (four-season
  memory, consecutive crop penalty), `crop-quality.ts#rotationPathogenPressure`,
  stubble/residue persistence; guard paths refuse late planting (0.7 void
  factor), un-vernalized stands (stay vegetative), untrafficable fields
  (`soilTrafficabilityReason`), broken combines (`rockIngestionOutcome`
  downtime / `checkMachineConfigure`), and wet bins (`siloHeatingRisk` /
  severe gate).
- **Not proven here**: no fixed-seed 730-day run was executed; the numbers above
  are source-derived, not a measured P&L.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Establishment costs post double-entry | `crop-operations.ts` handlers, `ledger.ts#postLedgerEntry` | source-verified |
| Revenue from persisted lot truth | `harvest.ts#harvestToInventory`, `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| NAV includes inventory | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants gate | `state/invariants.ts#assertStateInvariants` | source-verified |
| Cross-year stand state | `phenology.ts#advanceCropStandTick`, `clock.ts#advancePhase` | source-verified |
| Rotation / residue durability | `field-history.ts`, `crop-quality.ts#rotationPathogenPressure` | source-verified |
| Guard paths | `timing-curves.ts#finalPlantingCoverage`, `phenology.ts#stageForStandGdd`, `soil.ts#isTrafficable`, `harvest.ts#rockIngestionOutcome` | source-verified |

## Findings

- **WW-01 (Critical)**: the 365-day benchmark cannot reach harvest/revenue.
- **WW-02 (High)**: seed priced at 1¢/seed ($13,500/ac) makes the enterprise
  negative on source arithmetic regardless of agronomy. Even at the 80 bu/ac
  ceiling (80 × 600¢ = $480/ac), seed alone is ~28× gross.
- **WW-03 (High)**: the harvest-window end omits the year offset, placing the
  agent's planned date in the wrong year.

## Economic result

Not established/probed. Source arithmetic says the crop is **uneconomic as
priced**; this is a data/price finding (WW-02), not a profitability claim.

## Regression scenarios

- Positive (730-day fixed seed): autumn cost ledger entries in year 0; harvest
  + grain (and straw) sale in year 1; NAV marks the stored lot; invariants pass
  at both sides of the Day-365 save; second season rotates correctly.
- Negative (365-day fixed seed): the stand stays unharvested at day 365, no
  revenue posts, and the run ends at terminal state without a harness fault;
  closing the horizon at 365 must not drop or duplicate the stand.

