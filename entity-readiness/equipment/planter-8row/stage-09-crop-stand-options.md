# Stage 9 — Interaction with the crop enterprise it serves

**Stage verdict: Partially functional.** The plant-to-stand loop is real: a completed `plant` work order creates persisted `cropStand` population/quality and field compaction/history. Factory options are priced and stamped. But the planter's calibration error never reaches the stand (F-01), and the option weight reaches compaction only when the bound machine carries it or the caller passes `implementWeightKg` (F-04). All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| Plant completion is reached from scheduler on `status==='complete'` | `src/farmbench/engine/scheduler/index.ts:1660-1687` `applyCropWorkOrderCompletion` | source-verified | Executed |
| `applyPlantCompletion` creates `cropStand` with `populationFactor`, `seedQuality`, yield potential and persists it to `field.cropStand` | `engine/crop-completion.ts:439-678` (stand created 640-678, field write 724-740) | source-verified | Effective |
| Seed units ↔ population consistency is validated, not caller-labelled | `crop-completion.ts:460-478` (`expectedPopulationFactor`) | source-verified | Effective |
| `applyFieldOperationCompletion` returns state unchanged for `plant` (no second stand path) | `engine/crop-operations.ts:1000-1044` | source-verified | Exposed |
| `no_till_coulter` (250 kg, 45,000¢) and `precision_seed_meter` (40 kg, 85,000¢), both require `plant` | `engine/machinery.ts:677-712` `MACHINE_FACTORY_OPTIONS`; `tools/registry/machinery-configure.ts:171-242` capability check | source-verified | Exposed / Effective |
| Implement weight feeds compaction via `compactionUplift` | `engine/crop-completion.ts:681-715`; `engine/soil-grading.ts:93` `compactionUplift` | source-verified | Effective |
| Weight source is the **bound order machine**, not the attached implement | `engine/crop-operations.ts:96-143` `machinePhysicsForOrder`; option stamp at `tools/registry/machinery.ts:446-452` and `machinery-configure.ts:247-264` | source-verified | Effective (F-04) |
| Uncalibrated planter does **not** change populationFactor or seedQuality | `crop-completion.ts:549-554`, `584`, `650`; absence of any calibration import in crop files | source-verified | Effective (F-01) |
| Field history/stand persist and feed scoring | `crop-completion.ts:724-740`; `engine/scoring.ts:347-357` (compaction in environmental bucket) | source-verified | Settled |

## End-to-end trace

1. **Public tool / action + exact schema.** `plant_field` (stage 2); `configure_machine` with `options:['no_till_coulter','precision_seed_meter']`; `buy_machine` with `options` (stage 1). Schemas at `tools/registry.ts:262-266`, `398-427`.
2. **Registration / availability predicate.** `plant_field` in `fieldWorkToolEntries` (`registry.ts:134`); `configure_machine`/`buy_machine` in `machineryToolEntries`; no duplicate `plant` (uniqueness at `registry.ts:432-441`).
3. **Handler.** `createPlantingWorkOrder` builds `plant_crop` effectData (887-912), gates seed/frost/trafficability, activates via `maybeActivateCropWorkOrder`.
4. **Engine mutation.** On completion, `applyCropWorkOrderCompletion` → `applyPlantCompletion`: validates seed data (460-478), computes seedQuality (515-545), setupFactor (549-554), yieldPotential (577-603), creates stand (640-678), writes `field.cropStand` and compaction (681-740).
5. **Scheduler / Night caller.** `runScheduler` completion loop (`scheduler/index.ts:1611-1687`); machinery Night passes do not mutate the stand.
6. **Persisted state + invariants.** `cropStand.qualityHistory`, `populationFactor`, `compaction`, `fieldHistory`; invariant hub checks stand quality-ledger and sensitivities-sum-to-one (`lat.md/invariants.md:11`).
7. **Observation / alert.** `FieldObservation` includes stand population and compaction (`engine/observe.ts:512-533`, `1297-1299`); `get_replant_advice` alerts below-population stands (`observe-alerts.ts:840-860`).
8. **Ledger / NAV settlement.** Growing-crop value via `engine/crop-valuation.ts#growingCropValueCents`, haircut authority in `scoreFarmRun` (`engine/scoring.ts:FORCED_LIQUIDATION_HAIRCUITS`); compaction enters the environmental NAV bucket (347-357).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One plant path; both factory options registered with capability checks. |
| Reachable | Pass | Options purchasable/configurable; stand path reachable via public tools. |
| Executed | Pass | Scheduler completion drives stand creation. |
| Effective | **Partial** | Stand real; calibration consequence absent (F-01); weight seam conditional (F-04). |
| Observable + recoverable | Pass | Stand, population and compaction observable; replant advice exists. |
| Settled + durable | Pass | Stand/history persist into scoring. |
| Repeatable + economical | Pass (technical) | Second season sees persisted compaction/condition; no runtime replay. |

**Stage finding links:** F-01 (Critical), F-04 (High), F-02 (High, rate), F-03 (High, binding).
