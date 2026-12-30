# Stage 7 — Profit

Goal: determine whether the recorded 365-day year rewards dry grain and punishes wet handling through fuel, shrink, dockage and spoilage; separate technical support from persona economics; repeat a second wet/dry cycle; verify terminal lot quantities, ledger, NAV and invariants rather than inferring profit from a reference farm.

Evidence basis: `source-verified` for every mechanism; economic outcome **not re-probed**. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

## Technical support

| Mechanism | Direction | Source symbol | Evidence |
|---|---|---|---|
| Moisture-coupled harvest loss | Wet grain is penalised 0.4 pts/pt above safe; delay 0.3 pts/day; over-dry shatter priced separately (soybean 0.5 bu/ac per point below 11%) | `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `calibrated-weather.ts#soybeanShatterBushelsPerAcre` | source-verified |
| Drying fuel | Engine-owned `dryingFuelGalPerBuPerPoint` (calibrated band, midpoint 0.02 gal/bu/pt) × bushels × points, priced by `dryerFuelCostCents`; per-call bushel ceiling | `drying.ts#dryerBatchFuelGallons`; `#dryerFuelCostCents`; `#MAX_DRYER_BUSHELS_PER_CALL` | source-verified |
| Drying fee | Engine-owned catalog rate `elevator_drying_fee_cents_per_bu_per_point` midpoint | `storage.ts#dryingRateCentsPerBu`; `drying.ts#estimateDrying` | source-verified — **mis-scaled (DD-01)** |
| Elevator drying/shrink | `wetLotSettlementAdjustment` multiplies the same catalog fee by points and credits any fee already paid; scale shrink at the catalog per-point rate | `market-sale-paths.ts#wetLotSettlementAdjustment` | source-verified |
| Wet handling | Wet clocks, `SILO_HEATING`, 24-hour wet-bin spoilage, mixing share, mycotoxin sample grade at index ≥ 50 | `storage-logistics.ts#advanceWetHoldingClocks`; `drying.ts#mycotoxinRiskIndex`; `#effectiveGradeForLot` | source-verified |
| Cold/dry handling | Dry lots clear the wet clock; aeration lowers moisture and can lower the mycotoxin index; dried lots clear the aeration target and reset storage aging | `drying.ts#clearWetClockIfDry`; `#aerateGrainLot`; `storage-logistics.ts#withAerationMetadata` | source-verified |
| NAV | Inventory valued at `lot.valueCents`; refused-lot haircut; forced-liquidation inventory haircut 0.85 | `scoring.ts#computeNav`; `#refusedLotNavHaircutCents`; `#FORCED_LIQUIDATION_HAIRCUTS` | source-verified |
| Ledger | One posting per sale (`sellSpotLot`), one per Night storage/heating loss (`postMarketRealizedLoss`), once keys for drying fee/fuel and elevator tickets | `markets.ts#sellSpotLot`; `market-system.ts#createMarketSystem`; `drying.ts#dryerBatchOnceKey` | source-verified |

## Economic result (not re-probed)

- **No fixed-seed 365-day run was executed**, so no claim is made that this persona is profitable on seed 1 or on any reference seed. The prior reference farm is deliberately not used as evidence for this persona.
- **Source arithmetic shows a distortion in the persona's margin.** `dryingCostCents(wetBushels, rate)` charges `wetBushels × rate`, where `rate` is the catalog midpoint of `elevator_drying_fee_cents_per_bu_per_point` (corn: 6 c/bu/point). For 1,000 bu of corn at 22% dried to 15% (7 points), the on-farm fee is 6,000 c, while the elevator's `wetLotSettlementAdjustment` charges 1,000 × 6 × 7 = 42,000 c for the same points. Per point of moisture removed, on-farm drying is therefore ~7× cheaper than the catalog/elevator rate — it does not vary with points at all. This makes on-farm drying attractive for reasons unrelated to the actual moisture math and understates the cost of the "dry then sell" branch.
- The fuel and shrink legs are consistent: `dryerBatchFuelGallons` scales with points, and `estimateDrying` preserves dry matter so fewer bushels carry the same book dry-matter value. Wet handling is punished through the wet clock, silo heating, 24-hour wet-bin spoilage, the bin-mixing share and mycotoxin grading, and withheld elevator drying credit when a lot is dry.

## Second cycle and 365-day durability

- A second wet/dry cycle within one year is structurally supported: every cycle re-runs the same `L-<order.id>` lot mint, the `dryingBatches` queue is bounded to 24 with deterministic ids, and the `EVEN`/phase clock rolls day 365 → year rollover with the aeration expiry and wet clocks continuing.
- Terminal state is not merely inferred: `computeNav` reads inventory `valueCents`, `scoreFarmRun` reconciles `profitCents = terminal − opening`, and `assertStateInvariants` (including `assertDryingBatchState`, `assertHarvestSummaryState`, and the money sweep) runs on persisted snapshots.
- However, **technical support ≠ economic viability**: a second cycle and the year boundary were verified by source trace, not by executing a 365-day fixed-seed dispatch.

## Stage verdict

**Partially functional** (source-verified; economics not re-probed). The scoring, NAV, ledger and durability plumbing is live and consistent, and the wet-handling penalties are wired. The on-farm drying fee unit defect (DD-01) distorts the exact margin the persona optimises, so economic conclusions must wait on a fixed-seed dispatcher run after that fix.
