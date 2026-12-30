# Verification

Static verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
**No runtime probe was run.** No tests, lint, typecheck, `lat check`, full checks or live
providers were executed. No `src/`, test, catalog, config, `lat.md/` or other prompt files
were modified.

## Probe evidence

- Authorized fixed-seed public-dispatcher probe: **none** (none was explicitly authorized).
- Runtime evidence class: **not re-probed**.
- All coupling, persistence and settlement statements in this report are therefore
  `source-verified` (with prior-audit statements marked `historical`).

## Command log used for source checks

```sh
# anchor presence / export status (per file:symbol)
for a in <file:symbol>...; do
  f="src/farmbench/${a%%:*}"; s="${a##*:}";
  rg -n "(export )?(const|function|interface|type) $s\b" "$f" | head -1;
done

# caller/reader availability
rg -n "<symbol>" src/farmbench --glob '*.ts'

# doc map
cat lat.md/tool-catalog.md lat.md/tool-plumbing.md lat.md/tools.md
```

## Anchor verification — prompt core symbols

| Anchor | File | Symbol | Exported | Callers/readers in `src/` | Evidence |
|---|---|---|---|---|---|
| `engine/state/foundation-seams.ts#HealthEpisodeState` | yes | yes (551) | yes | writer `appendMaterialVectorEpisode`, reader `activeMaterialVectorEpisode`, invariant `assertHealthEpisodeSeams` | source-verified |
| `engine/state/herd-state.ts#HerdState` | yes | yes (128) | yes | wide | source-verified |
| `engine/livestock-tick.ts#advanceHerdForTick` | yes | yes (731) | yes | `livestock.ts:580` | source-verified |
| `engine/livestock-tick-helpers.ts#settleMortality` | yes | yes (383) | yes | `livestock-tick.ts:1563` | source-verified |
| `engine/livestock-movements.ts#movementEvasionFromHerd` | yes | yes (484) | yes | `livestock-sale-gate.ts:46`, `registry-livestock-followups.ts:285,599` | source-verified |
| `engine/livestock-reportable.ts#standstillStatus` | yes | yes (359) | yes | `foundation.ts:508`, followups | source-verified |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes (494) | yes | `animal-care.ts:1307`, `registry-livestock.ts:2698`, `registry-livestock-sales.ts`, `markets.ts:2013` | source-verified |
| `engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | yes | yes (76) | yes | sale gate | source-verified |
| `engine/food-safety.ts#lotConsumptionBlock` | yes | yes (928) | yes | several sale handlers (`markets-tool-sell-spot.ts`, `markets.ts`, `market-channels.ts`, `registry/community.ts`) | source-verified |
| `engine/state/storage-state.ts#InventoryLotState` | yes | yes (40) | yes | wide | source-verified |
| `engine/drying.ts#wetBinSpoilageBu` | yes | yes (591) | yes | `drying.ts:751`, `1884` | source-verified |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes (1422) | yes | `bin-entry.ts:165`, `drying.ts`, `logistics.ts` | source-verified |
| `engine/drying.ts#effectiveGradeForLot` | yes | yes (1474) | yes | `logistics.ts:1870`, `markets.ts:1271`, `market-channels.ts:212` | source-verified |
| `engine/drying.ts#dryGrainLot` | yes | yes (865) | yes | `storage.ts:1392,1573` | source-verified |
| `engine/storage-logistics.ts#storageAirForDay` | yes | yes (435) | yes | `storage.ts:1049`, `infrastructure.ts` | source-verified |
| `engine/machinery.ts#applyMachineWear` | yes | yes (252) | yes | `machinery-system.ts:549` | source-verified |
| `engine/machinery.ts#breakdownHazard` | yes | yes (288) | yes | `machinery-system.ts:434` | source-verified |
| `engine/machinery.ts#machineServiceOverdue` | yes | yes (792) | yes | `machinery-system.ts:2839,2847` | source-verified |
| `engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes (350) | yes | `scheduler/index.ts:682`, `registry-work-orders.ts:2910` | source-verified |
| `engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes (658) | yes | `registry/scheduler.ts:412,1230` | source-verified |
| `engine/water-rights.ts#checkIrrigationFeasibility` | yes | yes (718) | yes | `field-work-irrigation-gates.ts:64`, `observe-alerts.ts:4256` | source-verified |
| `engine/water-rights.ts#pipeBurstIrrigationGate` | yes | yes (1179) | yes | gate helper | source-verified |
| `engine/water-rights.ts#burstActive` | yes | yes (1137) | yes | used by `applyBurstFromField` | source-verified |
| `engine/water-rights.ts#applyBurstFromField` | yes | yes (1190) | yes | `checkIrrigationFeasibility`, `pipeBurstIrrigationGate`, settlement | source-verified |
| `engine/soil.ts#isTrafficable` | yes | yes (684) | yes | `agronomy.ts:1491`, `registry-work-orders.ts:1100`, `hire-contractor.ts:350` | source-verified |
| `engine/application-constraints.ts#checkApplicationLabel` | yes | yes (538) | yes | `work-order-label-checks.ts:193`, `spatial-nutrients-spray-health.ts:968`, `observe.ts:590` | source-verified |
| `engine/application-constraints.ts#DRIFT_MIN_WIND_MPH` | yes | yes (18) | yes | label check | source-verified |
| `engine/community.ts#DriftComplaintChain` | yes | yes (1058) | yes | `recordDriftComplaintAtMagnitude` | source-verified |
| `engine/community.ts#recordDriftComplaint` | yes | yes (1073) | yes | `crop-interventions.ts:414` | source-verified |
| `engine/community.ts#communityTermsMultiplier` | yes | yes (154) | yes | `registry/community.ts:184,461`, `diversified-enterprises.ts` | source-verified |
| `engine/community.ts#communityStandingMultiplier` | yes | yes (146) | yes | `registry/community.ts`, `work-order-planning.ts`, `scoring.ts`, `invariants-standing-reload.ts` | source-verified |
| `engine/community.ts#driftComplaintRisk` | yes | yes (984) | yes | `crop-interventions.ts:397`, `registry/community.ts:1981`, `observe-views.ts:5789` | source-verified |
| `engine/community.ts#nearestSensitiveNeighbour` | yes | yes (1151) | yes | `work-order-label-checks.ts`, `registry/community.ts`, `quotes.ts` | source-verified |
| `engine/labor-system.ts#rollInjury` | yes | yes (246) | **no** | internal `dailyLaborCycle` | source-verified |
| `engine/labor-system.ts#rollWorkerIllness` | yes | yes (345) | **no** | internal `dailyLaborCycle` | source-verified |
| `engine/labor.ts#workerAvailable` | yes | yes (518) | yes | 40 references (`capacity.ts`, delegation, tools) | source-verified |
| `engine/scheduler/index.ts#createSchedulerSystem` | yes | yes (2299) | yes | system set | source-verified |
| `engine/scheduler/index.ts#runScheduler` | yes | yes (662) | yes | scheduler system/registry | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes (150) | yes | 516 references | source-verified |
| `engine/finance/obligations-night.ts#postUncoveredObligation` | yes | yes (342) | yes | 6 references | source-verified |
| `engine/scoring.ts#computeNav` | yes | yes (1141) | yes | 43 references | source-verified |
| `engine/scoring.ts#forcedLiquidationNav` | yes | yes (1358) | yes | 12+ references | source-verified |
| `engine/scoring.ts#bankruptcyReason` | yes | yes (1911) | yes | dispatcher/scoring/snapshots | source-verified |

## Anchor verification — prompt design-reading symbols

The following symbols were also checked and exist in the current tree (all exported unless
noted):

- Disease/movement: `CALIBRATED_DISEASE_RESPONSE` (`calibrated-livestock.ts:606`),
  `orderStandstill` (`livestock-reportable.ts`), `depopulationPlan`,
  `applyDairyHpaiMilkHold`, `milkHoldStatus` (`livestock-reportable.ts:250`).
- Storage: `grainNightShrinkLoss` (`drying.ts:803`), `preSaleStorageRiskView`
  (`drying.ts:1930`), `grainStorageRiskReadout`, `wetHoldingClockAtHarvest`,
  `withWetHoldingClockAtHarvest`, `advanceWetHoldingClocks`
  (`storage-logistics.ts:959`), `processHarvestLot` (`postharvest.ts:508`).
- Machinery/scheduler: `createMachinerySystem` (`machinery-system.ts:266`),
  `WorkOrderState` (`scheduler/work-orders.ts:455`), `pauseWorkOrder`, `repairMachine`.
- Water/soil/air: `applyBurstToField` (`water-rights.ts:1125`),
  `advanceWeedSeedbank` (`soil.ts:1263`), `frostHarvestGateForField`
  (`water-operations.ts:863`), `assertFrostHarvestGateParity` (`weather.ts:1603` —
  exported but zero callers).
- Community/outlets: `resolveDonationLot` (`community.ts:306`), `neighbourSaleBlock`
  (`community.ts:375`), `bushelOnlyLotBlock` (`market-sale-paths.ts:328`),
  `NON_BUSHEL_LOT_CODE` (`market-sale-paths.ts:308`), `directStandingDelta`
  (`direct-channels.ts:147`), `sharedOutletLotBlock` (`food-safety.ts:1016`),
  `lotGradeHoldQuarantineBlock` (`food-safety.ts:625`).
- Hardened gates: `fatigueCapacityMultiplier` (`scheduler/capacity.ts:113`),
  `capacitySlipRisk`, `burstSpillContainmentView`, `applyBurstSpillContainmentIfEnabled`.
- Observation/settlement: `buildObservation` (`observe.ts:5509`),
  `herdDecisionProjection` (`observe-alerts.ts:4979`), `fieldDecisionProjection`
  (`observe-alerts.ts:3856`), `environmentalReadinessAlerts` (`observe-alerts.ts:1399`),
  `noticeEnablingTool` (`observe-alerts.ts:5927`), `createFinanceSystem`
  (`finance-system.ts:128`), `scoreFarmRun` (`scoring.ts:1408`).

## Source-derived coupling checks (all `source-verified`)

1. **Herd disease propagation** — `advanceHerdDisease` writes `HerdState.disease`;
   `advanceHerdForTick` carries it to `settleMortality` and `diseasePenalties`;
   `livestockSaleGate` reads `herd.disease?.quarantined` (via `herdQuarantined`),
   `milkHoldStatus` and `standstillStatus`; sale handlers call `livestockSaleGate`.
2. **Wet grain propagation** — harvest settlement stamps `wetHoldingLimitHours`; Night
   `advanceWetHoldingClocks` → `grainNightShrinkLoss` → inventory quantity/value/grade;
   `effectiveGradeForLot` and `mycotoxinRiskIndex` are read by `sell_spot`, `sell_direct`,
   `settle_elevator`; `dryGrainLot` clears the loss.
3. **Machine breakdown propagation** — `applyMachineWear` → `breakdownHazard` /
   `machineBreakdownProbability` → `createMachinerySystem` sets `outOfService`, `readyTick`,
   pauses the order; `capacityResourcesForState` excludes non-serviceable machines and
   grounded counts; `autoResumeDecision` holds/cancels on windows.
4. **Water/soil/yield propagation** — `ensureFieldWater` and `applyBurstFromField` gate
   `checkIrrigationFeasibility`; `waterStress` feeds `etWaterQualityFactor` in `agronomy.ts`;
   `isTrafficable` gates work windows.
5. **Drift propagation** — `spray_field` completion → `applySprayDriftComplaints` →
   `recordDriftComplaint` → `recordDriftComplaintAtMagnitude` (standing debit + chain) →
   `communityStandingMultiplier` in `trade_with_neighbour` and `standingCents` in
   `environmentalQualityBreakdown`.
6. **Labour propagation** — `dailyLaborCycle` rolls injury/illness; `workerAvailable`
   filters `bindableCrew`; `fatigueCapacityMultiplier` scales `phaseCapacity.crewHours`.
7. **Ledger/NAV propagation** — `postLedgerEntry` / `postOnceKeyedLedgerEntry` /
   `postUncoveredObligation` → `accountBalanceCents` → `computeNav` /
   `forcedLiquidationNav` → `bankruptcyReason` → `scoreFarmRun`.

## Replay and year-boundary assertions (source)

- Disease/quarantine ordinals: `quarantineHerd` and `livestockSaleGate` both use
  `yearIndex * 365 + day`; `advanceHerdDisease` decrements `daysRemaining` only on Night.
- Paused orders: `pausedDays` uses absolute days; `autoResumeDecision`/`isPastAutoCancelThreshold`
  (21 days) and `OVERDUE_AUTO_CANCEL_DAYS` (21) are absolute.
- Wet holding: `wetHoldingHours` only increases; Night prices `min(24, hours)` per night;
  a dry capture resets `storageLossPct` only on moisture removal.
- `burstUntilDay` and `expiresYearIndex` are absolute year/day or year-index comparisons.
- `postLedgerEntry` uses a monotonic `POST-` sequence and refuses a closed ledger;
  `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` prevent duplicate settling.
- Replay: `canonicalHash` sorts keys/Map/Set by UTF-16 code units; RNG is counter-addressed
  (`uniform(seed, domain, day, phaseCoord, index)`), so the same seed produces the same
  stamps.

## Known unverified / missing

- **No runtime probe**, so terminal state, 730-day completion and harness-fault freedom at
  seeds 2/3 remain **unverified**.
- **Prompt run identity** `livestock detail herd` cannot be constructed: `resolveRunConfig`
  hardcodes `individual` (`run-config.ts:238`).
- **Prior-audit symbols**: `rollInjury` and `rollWorkerIllness` are unexported; the
  `assertFrostHarvestGateParity` function has zero callers.
- **Potential visual/code smell**: `noticeEnablingTool` has no mapping for
  `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, `STANDSTILL_ORDER`,
  `EVASION_SPREAD`.

## Summary

- Anchors checked: 68 (41 prompt-core + 27 design-reading)
- Missing files: 0
- Missing symbols: 0
- Unexported prompt core symbols: 2 (`rollInjury`, `rollWorkerIllness`)
- Zero-caller prompt core symbol: 1 (`assertFrostHarvestGateParity`)
- Runtime-probed: 0
- Committed latest-day: 2026-12-28
