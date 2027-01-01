# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

Audit record: seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard` ·
active domains `farm`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class
**source-verified** only · runtime: **not re-probed** (no operator authorization for a
fixed-seed dispatcher probe).

## Evidence classes used

| Class | Used | Notes |
|---|---|---|
| `source-verified` | yes | Every claim in the stage docs and findings, re-read from the current tree |
| `committed-artifact` | no | No prior artifact treated as proof of current behaviour |
| `runtime-probed` | no | No dispatcher probe was run |
| `historical` | yes, cross-reference only | Prompt-supplied IDs SL-04/SL-05/SL-06/AUD-02/AUD-03 and prior FF-05/FF-06/FF-09 |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | 5 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#hireWorker` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-management.ts#seasonalCrewDemand` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-management.ts#isPeakHirePhase` | yes | yes | yes | 9 |
| `src/farmbench/engine/labour-management.ts#hireMarketPoolSize` | yes | yes | yes | 6 |
| `src/farmbench/engine/labour-management.ts#hireSurgeMultiplier` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-management.ts#hiringCostCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker` | yes | yes | yes | 5 |
| `src/farmbench/engine/labour-ramp.ts#ONBOARDING_PEAK_PHASES` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/workforce.ts#setStandingDuty` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#reserveHoursForState` | yes | yes | yes | 5 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-management.ts#trainWorker` | yes | yes | yes | 4 |
| `src/farmbench/engine/worker-performance.ts#performanceScore` | yes | yes | yes | 19 |
| `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/crew-morale.ts#moraleBand` | yes | yes | yes | 7 |
| `src/farmbench/engine/crew-morale.ts#resignationRisk` | yes | yes | yes | 21 |
| `src/farmbench/engine/safety.ts#evaluateWorkSafety` | yes | yes | yes | 10 |
| `src/farmbench/engine/safety.ts#safetyHazardRate` | yes | yes | yes | 3 |
| `src/farmbench/engine/labour-compliance.ts#ppeStatus` | yes | yes | yes | 14 |
| `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/labor-system.ts#rollInjury` | yes | yes | no | 2 |
| `src/farmbench/engine/labour-management.ts#payrollDepositCents` | yes | yes | yes | 9 |
| `src/farmbench/engine/labour-management.ts#payrollPenaltyCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/labour-management.ts#workersCompFarmCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` | yes | yes | yes | 12 |
| `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | yes | yes | yes | 21 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` | yes | yes | yes | 3 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | 5 |

## Source files cited

- `src/farmbench/engine/buyer-standing.ts` — present
- `src/farmbench/engine/crew-morale.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/direct-channels.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/labour-compliance.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/labour-ramp.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/safety.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/worker-performance.ts` — present
- `src/farmbench/engine/workforce.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry-work-order-zones.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/labor-performance.ts` — present
- `src/farmbench/tools/registry/labor-training.ts` — present
- `src/farmbench/tools/registry/labor.ts` — present
- `src/farmbench/tools/registry/workforce.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/validity.md` | yes |

## Caller / liveness checks (source-verified)

| Symbol | Caller status | Where |
|---|---|---|
| `labour-management.ts#seasonalCrewDemand` | **zero production callers** (public re-export only) | SL-11 |
| `safety.ts#safetyHazardRate` | **zero production callers**; `safetyIncidentRate` is live | SL-14 |
| `labor-system.ts#rollInjury` | module-private; called by `createLaborSystem` | live |
| `labour-ramp.ts#onboardingHoursFactorForWorker` | live in `scheduler/capacity.ts:363` and `task-assignments.ts:1088` | live |
| `workforce.ts#setStandingDuty` | live via `manage_workforce action=roster`; accepts `CARE_TASKS` only | SL-05 / SL-03 |
| `workforce.ts#workerSkillFactor` | live for non-flower harvest (`crop-completion-harvest.ts:1464`) and milking; **not** flower cut | SL-07 |
| `labour-compliance.ts#flowerCutPPEStocked` | live in `labor.ts#postFlowerCutLabour` | live |
| `labour-compliance.ts#ppeHazardFactor` / `#ppeStatus` | live in `labor-system.ts#rollInjury` / `get_worker_exposure` / `machinery-system.ts` | live |
| `labour-management.ts#payrollDepositCents` | only `payrollDepositCents(wagesPayable, 1)` telemetry call | SL-17 |
| `labour-management.ts#payrollPenaltyCents` | quoted in `labor-system.ts`; posted in `finance/payroll-night.ts` | live |
| `labour-management.ts#workersCompFarmCostCents` | live in `labor-system.ts:1063` claim posting | live |
| `market-system.ts#applyDeliveryWindowMisses` | live at Night (`market-system.ts:573`); treats bunches as bushels | SL-05 / SL-16 |
| `direct-channels.ts#directDeliveryOutcome` | live in `sell_direct`; no booking ⇒ not on time | SL-05 |
| `market-channels.ts#sell_direct` | live; never consumes a `scheduled` delivery row | SL-05 |
| `flower-enterprise.ts#settleFloristDemand` | live via `settle_florist_demand` (136.6) | live |
| `infrastructure-assets.ts#flowerCoolerCapacityGate` | live in `hold_flowers`; whole-lot refusal | SL-10 |
| `observe-alerts.ts#flowerCoolerAlerts` | live in `domainObservationAlerts`; enabling tool `sell_product` | SL-15 |
| `observe-alerts.ts#crewPayRampProjection` | live in `buildObservation.readiness.crew`; wrong phase argument | SL-13 |
| `scoring.ts#scoreFarmRun` | live; no `flower` NAV bucket | SL-08 |

## Findings confirmed this pass

- **SL-01 (Critical)**: `postFlowerCutLabour` compares `flowerCutHoursForAcres` (cap 24)
  to one worker's `shiftHours × 1.5` (max 18) ⇒ any cut above ~1.5 acres (12 h shift) is refused
  `OPERATOR_EXHAUSTED`.
- **SL-02 (High)**: the flower cut's hand-harvest gate reads only a custom contractor crew.
- **SL-03 (High)**: `flower_cutter` specialty cannot bind `harvest`; `flower_cut` duty is
  unreachable.
- **SL-05 (High, half-resolved)**: no crew-linked delivery duty; a booked florist delivery is
  not consumed by the sale and becomes a next-night miss.
- **SL-07 (High)**: training/coaching/ramp do not affect flower cut speed, quality or pay.
- **SL-08/SL-09/SL-10/SL-11/SL-12/SL-13 (Medium)** and **SL-14..SL-17 (Low)**: see
  [findings-and-fixes.md](findings-and-fixes.md).

The prompt's `flower`-labor missing capabilities are recorded with owners: per-stem cost basis
(SL-09), crew-linked delivery gate (SL-05), and NAV line (SL-08). No invented symbols
(`flowerCuttingCrew`, `stemCutLaborRate`, `floristDeliveryCommitment`,
`fatiguedFlowerCutter`) are cited.

## Summary

- Anchors checked: 50
- Missing anchors: 0
- Zero-caller anchors: 2 (`seasonalCrewDemand`, `safetyHazardRate`)
- Unexported anchors: 1 (`rollInjury`, module-private but live)
- lat.md references unresolved: 0
- Findings: 1 Critical, 4 High, 7 Medium, 4 Low
- Runtime probe: **not performed** — all runtime outcome claims are explicitly flagged

---

## Remediation verification (2026-12-31)

Narrow commands only (each run with `timeout 180`). No full suite, whole-repo
type check, build or benchmark was run.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` | **pass** — 15 tests, 45 expect() calls |
| `bun test tests/unit/engine/flower-cut-labour-gate.test.ts` | **pass** — 4 tests |
| `bun test tests/cut-hours.test.ts` | **pass** — 3 tests |
| `bun test tests/unit/engine/enh-flower-cut-settlement.test.ts` | **pass** — 4 tests |
| `bun test tests/unit/engine/enh-flower-cost-stack.test.ts` | **pass** — 4 tests |
| `bun test tests/unit/v6-flower-farmer.test.ts` | **pass** — 11 tests (SL-08/SL-10/SL-15 existing regressions) |
| `bun test tests/unit/engine/harvest-logistics.test.ts tests/unit/engine/hired-labour-management.test.ts` | **pass** — 12 tests |
| `bun test tests/owner-labour.test.ts` | 3 pass, 1 fail — EB-070 flower PPE now passes; pre-existing unrelated EB-054 night-recovery expectation (68 vs 74) |
| `bun test tests/unit/entity-readiness/crops-pumpkin.test.ts` | 24 pass, 2 fail — PF-PUMPKIN-07 now passes after the zoned hand-harvest gate; pre-existing unrelated PF-PUMPKIN-02/11 |
| `bun test tests/flower-cooler.test.ts` | 10 pass, 1 fail — pre-existing unrelated cull disposal expectation |
| `bun test tests/unit/agent-readiness-v2-crew-solo.test.ts` | 6 pass, 3 fail — pre-existing unrelated (coached track quality, payroll markers, roundsLeft) |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 14 pass, 1 fail — pre-existing unrelated wet-zone storability |
| `bunx biome check <touched files>` | pass for the new test file; remaining diagnostics on touched source files are pre-existing warnings/lints (e.g. `care.ts` `useIndexOf`, `noShadow` warnings) |
| `lat check` | runs; 266 pre-existing repo-wide documentation errors (none reference `lat.md/flowers.md` or this report) |

### New regression coverage

`tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` — 15 tests:

- SL-01: 20-acre cut settles with a 4-hand crew (60 h per-hand share); single
  hand refuses `OPERATOR_EXHAUSTED`.
- SL-02: 4 employed qualified cutters satisfy `handHarvestCrewCovers`; 0 do not.
- SL-03: `flower_cutter` binds a `cut_flowers` harvest, `machine_operator` does
  not; `flower_cutter` refused on `corn`; `manage_workforce action=roster
  task=flower_cut` returns `OK`.
- SL-05/SL-16: `schedule_delivery` books a florist bunch slot; consuming the
  booking prevents the next-Night miss; bunch misses report `unit: 'bunch'` and
  the per-bunch penalty while grain stays per-bushel.
- SL-07: trained cutter grades a higher bunch value; ramped cutter books more
  hours.
- SL-09: posting stores `bunches` and `costPerBunchCents`; budget matches.
- SL-11: June cut day is a `flower_cut` peak phase; `get_hire_market` publishes
  `seasonalCrewDemand`.
- SL-12: queued short-crew harvest order raises a `manage_harvest` alert that
  clears when the crew is covered.
- SL-13: harvest-window ramp readout reports 16 days, off-peak 14.
- SL-14: `safetyIncidentRate` agrees with `safetyHazardRate`; certified halved.
- SL-17: two Night passes never publish `payrollDepositCents`.

### Symbols changed

- `src/farmbench/engine/labor.ts` — `FLOWER_CUT_CREW_SIZE`, `flowerCutHoursForAcres`, `FlowerCutLabourPosting`, `postFlowerCutLabour`.
- `src/farmbench/engine/scheduler/capacity.ts` — `HAND_HARVEST_LABOUR` reads the shared crew/hours constants.
- `src/farmbench/engine/harvest-logistics.ts` — `handHarvestCrewCovered`.
- `src/farmbench/tools/harvest-gates.ts` — `handHarvestCrewCovers` delegates to the shared predicate.
- `src/farmbench/tools/registry-work-order-harvest.ts` — zoned harvest now runs the hand-harvest gate; field-stand crop fallback.
- `src/farmbench/engine/workforce.ts` — `requiredSpecialtyForOperation`, `workerSkillFactor(state, id, op, cropId)`.
- `src/farmbench/engine/scheduler/index.ts` — `operatorQualifiedForOperation` crop-aware specialty.
- `src/farmbench/engine/care.ts` — `flower_cut` care task (spec + expense account).
- `src/farmbench/engine/crop-completion.ts` — `workerSkillFactor` applied, `bunches` passed to the labour posting.
- `src/farmbench/engine/crop-zone-commit.ts` — zone bunch count passed to the posting.
- `src/farmbench/engine/flower-enterprise.ts` — `costPerBunchCents` budget field; `settleFloristDemand` consumes bookings.
- `src/farmbench/engine/direct-channels.ts` — `consumeDeliveryBookings`.
- `src/farmbench/tools/registry/market-channels.ts` — `sell_direct` consumes fulfilled delivery bookings.
- `src/farmbench/tools/registry/logistics.ts` — direct delivery-slot destinations, unit-aware capacity, `bookedDeliveryUnits`.
- `src/farmbench/engine/market-system.ts` — `DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH`, `deliveryMissPenaltyCentsFor`, unit-aware miss notice.
- `src/farmbench/engine/labour-ramp.ts` — `onboardingPhaseForDay` (with `flower_cut` windows), `ONBOARDING_PEAK_PHASES` `flower_cut`.
- `src/farmbench/engine/task-assignments.ts` — re-exports `onboardingPhaseForDay`.
- `src/farmbench/engine/labour-management.ts` — `HIRE_SURGE_MULTIPLIERS` `flower_cut`.
- `src/farmbench/tools/registry/labor.ts` — `get_hire_market` calls `seasonalCrewDemand` and publishes it.
- `src/farmbench/engine/observe-alerts.ts` — `handHarvestCrewAlerts`; `crewPayRampProjection` uses the onboarding phase.
- `src/farmbench/engine/safety-system.ts` — `safetyIncidentRate` delegates to `safetyHazardRate`.
- `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/state/invariants-extra.ts` — removed tautological `payrollDepositCents` telemetry.
- `lat.md/flowers.md` — documents the crew-share, specialty/ramp and per-bunch cost contract.
