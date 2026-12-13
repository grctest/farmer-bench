# Consequence audit 03 — chain reaction and cross-entity propagation

Audits how one local failure travels through shared people, equipment, water, soil, air, neighbours, storage and finance into a farm-wide loss, following persisted ids and published authorities rather than narrative adjacency.

## Scope

Propagation is audited as a mechanism. A coupling counts only when a persisted field at the source is read by a live consumer at the target. Individual enterprises, weather events and buyers are coupling paths only.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for cascades that mature next season; `realism_v1` for per-pen/zone/grid spread |

## Evidence classes

- **source-verified** — read in current `src/farmbench` source for this audit.
- **committed-artifact** — non-test `lat.md/` documentation or the repo tree.
- **historical** — prior `prompt_results/` text, read from git history; used only to suggest probes.
- **runtime-probed** — none. Runtime was **not re-probed**; no fixed-seed dispatcher probe was authorized.

## Overall verdict

**Partially functional.**

Every matrix coupling has a verified source field and a live reader at the target: disease episodes reach the sale gate and processor, wet-grain stamps reach the dryer and buyer grade, machine wear reaches shared capacity and order cancellation, water bursts reach field irrigation gates, drift reaches neighbour standing, buyer terms and marketing contracts, worker illness reaches scheduler capacity, and obligations reach the ledger and NAV. One Medium gap is carried by the shared sale-gate distance authority (`livestock-sale-gate.ts`), and two Low defense-in-depth gaps remain (processor acceptance helper, honey withdrawal split).

## Technical-support result

- Animal→herd: [[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]], `HerdState.disease` ([[src/farmbench/engine/state/herd-state.ts#HerdState]]), [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]], [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]].
- Herd→buyer: [[src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd]], [[src/farmbench/engine/livestock-reportable.ts#standstillStatus]], [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], `LIVESTOCK_SALE_GATE_CODES`, [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- Wet grain: [[src/farmbench/engine/state/storage-state.ts#InventoryLotState]] (`wetHoldingHours`), [[src/farmbench/engine/drying.ts#wetBinSpoilageBu]], [[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]], [[src/farmbench/engine/drying.ts#dryGrainLot]], [[src/farmbench/engine/storage-logistics.ts#storageAirForDay]].
- Machines: [[src/farmbench/engine/machinery.ts#applyMachineWear]], [[src/farmbench/engine/machinery.ts#breakdownHazard]], [[src/farmbench/engine/machinery.ts#machineServiceOverdue]], [[src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState]], [[src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision]].
- Water: [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]], [[src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate]], [[src/farmbench/engine/water-rights.ts#applyBurstFromField]], [[src/farmbench/engine/water-rights.ts#applyBurstToField]] (called from `agronomy.ts:2140`), [[src/farmbench/engine/soil.ts#isTrafficable]].
- Drift: [[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]], [[src/farmbench/engine/community.ts#driftComplaintRisk]], [[src/farmbench/engine/community.ts#recordDriftComplaint]], [[src/farmbench/engine/community.ts#DriftComplaintChain]], [[src/farmbench/engine/community.ts#communityTermsMultiplier]]; filed from `crop-interventions.ts:412`.
- People: [[src/farmbench/engine/labor-system.ts#rollInjury]], [[src/farmbench/engine/labor-system.ts#rollWorkerIllness]], [[src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier]], [[src/farmbench/engine/scheduler/capacity.ts#capacitySlipRisk]].
- Finance: [[src/farmbench/engine/ledger.ts#postLedgerEntry]], [[src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation]], [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]], [[src/farmbench/engine/scoring.ts#bankruptcyReason]].

## Economic result

- Each chain terminates in a persisted ledger/standing/NAV effect: processor cash and head removal, drying fees and grade discounts, repair parts, water-right purchase, community standing and buyer terms, injury payroll, uncovered obligations.
- Postings are once-keyed and balanced, and NAV reads the same degraded state on both holding and forced bases.
- The sale-gate distance hop (F1) can understate quarantine liability; the other findings are defense-in-depth and do not currently mint cash.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout (committed-artifact).
- Seeds 2/3, 730 days and `realism_v1` were reasoned from source; no replay was executed.
- No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.
- The older run in this folder was read from git history as historical evidence and replaced; its findings were re-verified in current source.
