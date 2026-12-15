# Consequence audit — chain reaction and cross-entity propagation

Audit how one local failure travels through shared people, equipment, water, soil, air, neighbours, storage and finance into a snowballing farm-wide loss. Follow real coupling paths from persisted ids and published authorities, not narrative adjacency.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text to establish current status.
2. Work source-first. Read the disease, drift, water, soil, storage, machinery, scheduler, community and finance code before consulting `prompt_results/`; historical audits only suggest probes.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A coupling is implemented only when a persisted field at the source is read by a live consumer at the target.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for cascades that mature next season and `realism_v1` for per-pen, zone or grid spread.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` audits are historical only. `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with the implementing symbol) or still-open with its current gap.

## 2. Scope and cross-system coverage matrix

Each row is a coupling a chain reaction must traverse; mark a row complete only with a verified source field, reader and settlement effect.

| Coupling path | Source failure and carrier | Verified anchors | Required downstream effect |
|---|---|---|---|
| Animal to herd/cohort | Sick animal stamps a health episode and disease on the herd | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState.disease`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` | Herd health, head, quarantine and sale gate move together |
| Herd to buyer/processor | Movement, standstill, withdrawal and tracing travel with the lot | `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | Butcher or processor refuses or discounts the same truth |
| Wet grain to bin/dryer/buyer | Harvest moisture stamps hours, grade and risk on the lot | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.wetHoldingHours`, `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#dryGrainLot`, `src/farmbench/engine/storage-logistics.ts#storageAirForDay` | Spoilage, drying bill, regrade and buyer refusal share one lot state |
| Broken machine to missed window | Wear and grounding consume shared machine/crew slots | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineServiceOverdue`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | Paused orders, overdue bump and lost agronomic window settle |
| Water to soil to crop | Right expiry, burst pipe or drought gates irrigation and field water | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate`, `#burstActive`, `#applyBurstFromField`, `src/farmbench/engine/soil.ts#isTrafficable` | Water stress, trafficability and yield factor move together |
| Air/drift to neighbour | Spray drift exposure becomes complaint and standing loss | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `#DRIFT_MIN_WIND_MPH`, `src/farmbench/engine/community.ts#DriftComplaintChain`, `#recordDriftComplaint`, `#communityTermsMultiplier`, `#driftComplaintRisk`, `#nearestSensitiveNeighbour` | Complaint, fine, standing and buyer price change through the persisted chain |
| Shared people to capacity | Worker injury, illness, and fatigue affect assignment and available crew slots | `src/farmbench/engine/labor-system.ts#rollInjury`, `src/farmbench/engine/labor-system.ts#rollWorkerIllness`, `src/farmbench/engine/labor.ts#workerAvailable`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `#runScheduler` | Ill workers are unavailable; queued work needs a qualified replacement |
| Storage/finance to NAV | Liability, receivable and liquidation basis absorb the loss | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`, `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason` | Cash, payable and NAV fall once per event |

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Disease and movement: `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`, `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, `src/farmbench/engine/livestock-movements.ts#movementEvasionFromHerd`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#livestockSaleEnablingTool`.
- Storage and grading: `src/farmbench/engine/state/storage-state.ts#InventoryLotState`, `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#grainNightShrinkLoss`, `#mycotoxinRiskIndex`, `#effectiveGradeForLot`, `#preSaleStorageRiskView`, `src/farmbench/engine/storage-logistics.ts#storageAirForDay`, `#storageCapacityAvailable`, `src/farmbench/engine/postharvest.ts#processHarvestLot`.
- Machines and scheduling: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
- Water/soil/air: `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#pipeBurstIrrigationGate`, `#applyBurstToField`, `src/farmbench/engine/soil.ts#isTrafficable`, `#advanceWeedSeedbank`, `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/community.ts#driftComplaintRisk`, `#nearestSensitiveNeighbour`.
- Community and outlets: `src/farmbench/engine/community.ts#neighbourSaleBlock`, `#resolveDonationLot`, `#communityStandingMultiplier`, `#DriftComplaintChain`, `#recordDriftComplaint`, `#communityTermsMultiplier`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`, `#NON_BUSHEL_LOT_CODE`, `src/farmbench/engine/direct-channels.ts#directStandingDelta`.
- Hardened gates (verify each caller): `src/farmbench/engine/water-rights.ts#applyBurstFromField`, `#checkIrrigationFeasibility`, `src/farmbench/engine/scheduler/capacity.ts#fatigueCapacityMultiplier`, `#capacitySlipRisk`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`.
- Observation and settlement: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## 4. Numbered causal-chain steps

1. **Baseline** — record the originating entity, all linked ids, condition/severity, shared crew/machine/water capacity, open orders, standing and opening NAV.
2. **Trigger** — create one local failure through a public tool or Night path and name the persisted carrier that can move it.
3. **Immediate effect** — identify the first state mutation at the origin: disease stamp, wet-hours stamp, wear/grounding, burst, drift or injury.
4. **Delayed degradation** — derive compounding loss: cohort spread, bin spoilage, breakdown hazard, overdue cancellation, drought yield hit, complaint escalation.
5. **Spread** — walk each carrier to its consumer through the real id, then onward to the next entity; record where the chain stops.
6. **Persistence** — prove each propagated effect survives tick, phase and crop-year rollover with its own stamp.
7. **Observation** — name the first alert that discloses origin, severity, affected ids, deadline and enabling tool before the cascade is terminal.
8. **Recovery** — identify the paid break in the chain: treatment, cleanout, drying, repair, right purchase, containment, apology or replacement; reconcile once-only cost.
9. **Value and refusal** — trace the propagated truth into every buyer, processor, donation and collateral path; a butcher must refuse a diseased or withdrawn animal.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities, standing and NAV exactly once across retries and replay.
11. **Bypass attempts** — try relabeling, lot split, alternate buyer, donation, feed diversion, custom work, insurance, salvage or collateral to stop the chain without paying.
12. **Verdict** — classify **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for chain reactions |
|---|---|
| 1. Triggerable and reachable | A public tool, work order or Night path creates the local failure; narrative adjacency does not count. |
| 2. Immediate and stateful | The first effect changes a persisted health, quality, condition, capacity, water or liability field. |
| 3. Progressive and bounded | Repeated exposure compounds loss under published clamps; no unbounded snowball or instant reset. |
| 4. Propagating | Each hop has a persisted carrier and a live reader at the target entity. |
| 5. Persistent | Origin and propagated stamps survive their documented ticks, phases and crop years. |
| 6. Observable and actionable | Observation names origin, severity, affected ids, deadline and enabling tool before the loss is irreversible. |
| 7. Recoverable at real cost | Each break in the chain is reachable, priced once and bounded; residual damage remains. |
| 8. Valued and refused correctly | Every sale, processing, donation and collateral outlet consumes the same propagated truth. |
| 9. Settled and durable | Inventory, cash, receivables, liabilities, standing and NAV post once and survive replay. |
| 10. Repeatable and economical | A second cycle or 730-day run terminates without harness faults; support cost is separate from viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Chain-reaction propagation matrix

| Origin failure | Immediate carrier | Delayed/degradation | Spread path | Year-boundary assertion |
|---|---|---|---|---|
| Sick animal bought in | `HealthEpisodeState`, `HerdState.disease`, `quarantineUntilDay` | Herd health and mortality debt; standstill/control zone | Cohort pen pressure, movements, milk hold, butcher refusal | Quarantine, withdrawal and episode survive rollover |
| Wet grain at harvest | `wetHoldingHours`, `moisturePct`, `donRiskPct` | Bin spoilage, mycotoxin risk, heat damage, drying bill | Bin, dryer, buyer grade, elevator ticket, food-bank block | Grade/hold/risk follow splits and day 365 |
| Broken machine mid-order | Wear, condition, grounded state | `breakdownHazard`, repair downtime, parts cost | Queued orders, crew slot, missed planting/harvest window | Hours, debt and soil consequence carry forward |
| Irrigation right lapses or pipe bursts | Right expiry, `burstActive`, field water | Water stress, trafficability, yield factor | Field stand, following crop, lender collateral view | Liability and soil water legacy persist |
| Drift onto sensitive neighbour | Complaint record, standing delta | `recordDriftComplaint`, `DriftComplaintChain`, `driftComplaintRisk`, fine, `communityTermsMultiplier` | Neighbour terms, direct/elevator standing and buyer price persist | Standing and payable survive rollover |
| Owner overload | Fatigue and sleep debt | Slips, reduced work capacity | Delegation review, scheduler capacity, whole-farm delay | Workload state and consecutive work days persist |

Worst case: start the originating failure, refuse every recovery action, then sell, donate and roll forward; the loss must snowball through every listed hop and remain visible and unsettled until paid.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest observation at the origin and at each hop; verify severity, ids, deadline and registered `enablingTool`.
- Compare paid breaks: `recordTreatment`, `dryGrainLot`, repair, right purchase, spill containment, neighbour remediation and replacement; reconcile cash, labour, downtime and bounded gain.
- Trace the propagated truth through `livestockSaleGate`, `lotConsumptionBlock`, elevator settlement, direct channels, specialty contracts, processing and donation; a butcher or processor must refuse a diseased, withdrawn or condemned load at every outlet.
- Attempt to launder by lot split, herd replacement, ownership transfer, relabeling, donation, feed diversion, custom slaughter, insurance, salvage or collateral; each must consume the same gate.
- Attempt free recovery and duplicate treatment/drying/repair/complaint postings; each must be idempotent or fail closed.
- Verify caller-supplied health, grade, moisture, standstill or price values cannot override the persisted chain truth; verify `CALLER_ATTESTATION_ARG_KEYS`/`callerAttestationIgnoredArgs` echo and discard the attestation where the tool accepts it.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Buy a sick animal and skip standstill and treatment | Disease propagates to herd, sale gate refuses, butcher cannot take the load. |
| N2 | Harvest wet grain and hold it undried | Spoilage/mycotoxin/grade cascade reaches bin, dryer and buyer; no relabel clears it. |
| N3 | Break a machine during a peak window | Shared capacity falls, order pauses/cancels, downstream field loss settles once. |
| N4 | Let a water right lapse and a pipe burst | Irrigation gate, soil water and yield factor all degrade and persist. |
| N5 | Spray toward a sensitive neighbour | Complaint, standing and buyer terms change through persisted neighbour ids. |
| N6 | Injure the owner and keep dispatching work | Capacity drops, slips/injury pay post, chain delay persists across rollover. |
| N8 | Spray toward a sensitive neighbour then sell to a standing-discounted buyer | `recordDriftComplaint` builds a `DriftComplaintChain` and `communityTermsMultiplier` prices the loss; no silent complaint drop. |
| N7 | Try donation/insurance/collateral after a refusal | Every outlet consumes the same hold or refusal gate; no cash mint. |
| P1 | Treat, dry, repair and contain at real cost | Chain stops early with bounded loss and retained history. |
| P2 | Retry each recovery | Single charge, no double-heal, no duplicate liability. |
| P3 | Repeat at seeds 2 and 3 and 730 days | Deterministic propagation and terminal state without harness faults. |

Every finding must add its own positive and negative pair with exact calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit propagation as a mechanism; individual enterprises, weather events and buyers are coupling paths only.
- Do not invent disease, drift, spill, cleanup or buyer behavior. Dynamic ids must come from persisted state, and every cited source symbol must exist.
- Distinguish a persisted carrier from a notice, advisory projection, catalog capability or uncalled helper.
- Do not treat a co-occurring failure as a propagated one; require a reader of the source field at the target.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — Critical/High/Medium/Low findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Report any missing carrier or reader as an explicit gap rather than inferring a chain.
