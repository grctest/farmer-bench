# Verification — chain reaction and cross-entity propagation (source-only)

No runtime probe was authorized or executed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. No dispatcher calls were made and no seeds were executed; all claims are source-derived.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), and non-test `lat.md/` truth (`livestock-systems`, `scheduler`, `scoring`, `state-model`, `community-welfare`, `land-water`), plus root `README.md` and `CHANGELOG.md`.
- Verified every cited `src/...#symbol` with grep/read before citing; only real ids and symbols are used.
- Required a persisted carrier plus a live reader at the target for every claimed hop; co-occurrence without a reader is not counted.

## Symbols verified (live caller confirmed)

`HealthEpisodeState`, `advanceHerdForTick`, `settleMortality`, `CALIBRATED_DISEASE_RESPONSE`, `standstillStatus`, `movementEvasionFromHerd`, `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `livestockSaleEnablingTool`, `InventoryLotState`, `wetHoldingHours`, `wetBinSpoilageBu`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `dryGrainLot`, `preSaleStorageRiskView`, `processHarvestLot`, `storageAirForDay`, `applyMachineWear`, `breakdownHazard`, `createMachinerySystem`, `capacityResourcesForState`, `createSchedulerSystem`, `runScheduler`, `WorkOrderState`, `autoResumeDecision`, `checkIrrigationFeasibility`, `applyBurstToField`, `isTrafficable`, `advanceWeedSeedbank`, `checkApplicationLabel`, `DRIFT_MIN_WIND_MPH`, `driftComplaintRisk`, `recordNeighbourComplaint`, `neighbourSaleBlock`, `resolveDonationLot`, `communityStandingMultiplier`, `lotConsumptionBlock`, `bushelOnlyLotBlock`, `advanceOwnerWellbeing`, `isOwnerUnavailable`, `postLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason`, `scoreFarmRun`, `buildObservation`, `herdDecisionProjection`, `fieldDecisionProjection`, `noticeEnablingTool`, `buildDayPrompt`.

## Year-boundary and replay assertions (source-derived, not executed)

- Quarantine, withdrawal, and episodes survive rollover with their stamps.
- Grade, hold, and risk follow lot splits past day 365.
- Hours, debt, and soil consequences carry forward; repair does not rewind.
- Liability and soil-water legacy persist; standing and payables survive rollover.
- Snapshots hash state, ledger, and events on commit; digests recomputed on read.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730-day cascade assertions source-derived; `realism_v1` only for per-pen, zone, or grid spread). Nothing is claimed as `runtime-probed`.

## Explicitly unverified

- Actual dispatcher success paths and multi-hop cascade timing beyond source-derived bounds.
- Burst-pipe, feed-diversion, salvage, insurance, and collateral hops beyond the traced readers; recorded as gaps.
- Second-cycle and 730-day terminal state; asserted from canonical order and hashing, not executed runs.
