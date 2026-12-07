# Stage 05 - Management practices: best and worst

**Stage question:** Do seedbed, planter setup, depth/downforce, calibration, spray compliance, residue/tillage and bee-hazard decisions actually change persisted `corn_early` state, and do blocked operations stay recoverable?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | `plant_field`, `spray_field`, `till`, `hire_contractor`, `manage_workforce` and the calibration tools are registered. |
| Reachable | PASS | source-verified | The planting/sowing gates (trafficability, carryover, machine/operator) expose reasons and enabling tools before any charge. |
| Executed | PASS | source-verified | Seedbed, downforce, plate/meter, calibration and till-policy factors are computed inside the completion handlers; a no-till field refuses a till order. |
| Effective | PARTIAL | source-verified | Most factors materially change the stand; the catalog's 0.955 final-stand fraction is not applied, so establishment is optimistic. |
| Observable & recoverable | PASS | source-verified | Rejections carry codes and enabling tools; queued orders stay resumable; dig checks expose planter issues. |
| Settled & durable | PASS | source-verified | The stand persists population/seed quality factors; a refused order posts nothing. |
| Repeatable & economical | NOT PROBED | - | No season run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Seedbed factor prices preparation and population | `engine/crop-interventions.ts#plantingSeedbedFactor`; consumed `engine/crop-completion.ts:1011-1028` | source-verified | confirmed |
| Downforce outside 40-150 psi loses establishment | `engine/crop-interventions.ts#downForceEstablishmentFactor` | source-verified | confirmed |
| Planter depth has a crop optimum (2 in for corn/early) | `engine/timing-curves.ts:757-803` `PLANTER_DEPTH`/`planterDepthFactor` | source-verified | confirmed |
| Wrong plate/meter loses singulation | `engine/crop-completion.ts:466-481` `plateMeterEstablishmentFactor`, `:947-965` | source-verified | confirmed; `corn_early` normalises to `corn` at `:471` |
| Overdue planter calibration thins the stand | `engine/crop-completion.ts:911-940` (`planterSeedErrorPct`, `unevenEmergencePenaltyPct`) | source-verified | confirmed |
| Precision meter earns a bonus | `engine/crop-completion.ts:464`, `:958-965` | source-verified | confirmed |
| Mulch-before-till bonus applies to `corn_early` | `engine/timing-curves.ts:1141-1150`; `engine/crop-completion.ts:966-1000` | source-verified | confirmed at **planting**, not harvest (F-17) |
| No-till field refuses a till order | `engine/tillage-policy.ts:74-114`; `tools/registry-work-orders.ts:531-538`; invariant `engine/state/invariants-extra.ts:1874` | source-verified | confirmed |
| Till policy scales fuel/erosion/residue/compaction | `engine/tillage-policy.ts:23-60`; settled in `engine/crop-operations.ts:1723-1838` | source-verified | confirmed |
| Spray efficacy prices over-application and overlap | `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `engine/crop-interventions.ts#sprayCoverageEfficacy` | source-verified | confirmed |
| REI entry is blocked by default, override logged | `engine/crop-interventions.ts#reiEntryOutcome` | source-verified | confirmed |
| Bee-hazard bloom spray factor 0.88 applies | `engine/crop-quality.ts:2036` `beeHazardYieldFactor`; consumed `engine/crop-completion-harvest.ts:1079-1099` | source-verified | confirmed |
| 53 L/ha is the operative planting rate | `catalog/data/crops/corn_early.json:41-43` `fs25_reference_seed_rate`; `get_crop_guide` labels it provenance-only (`tools/registry/observability.ts:1744-1749`) | source-verified | **not operative** (F-19); the live rate is 33,500 seeds/ac |
| 0.955 final-stand fraction reaches realized population | only `canola` applies it (`engine/crop-completion.ts:1003-1010`); `corn_early` gets `finalStandFraction = 1` | source-verified | gap (F-04) |
| Machine physics derives passes/hours from implement geometry | `engine/crop-operations.ts:389` `machinePhysicsForOrder` | source-verified | confirmed |
| Blocked work remains recoverable | queued orders + `activate_work_order`; `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts`) | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `plant_field` (order 11), `spray_field` (15), `harvest_field` (17), `till`/work-order verbs through `createOperationWorkOrder`, `set_tillage_system`, `manage_workforce`.
2. **Schema / availability.** `plant_field` is phase `*`; spray is `M/A/E`; till variants are phase-gated by the work-order registry. Schemas admit `seedUnits`, `variety`, `planterDepthIn`, `downForcePsi`, `seedPlateId`, `meterSetting`, zone scope and `trafficOverride`.
3. **Handler.** `createPlantingWorkOrder` validates variety, seed inventory, acres, depth/downforce, final-planting status, rotation warnings and seed cost, then proposes/activates the order. `createOperationWorkOrder` refuses a till on a no-till field.
4. **Engine mutation.** On completion `applyPlantCompletion` (`crop-completion.ts:760`) writes populationFactor, seedQuality, yield potential and sensitivities. Till passes settle residue/compaction in `applyFieldOperationCompletion` (`crop-operations.ts:1533`). Spray completion applies efficacy, drift, REI and resistance.
5. **Scheduler / Night.** `runScheduler` binds machine/operator, advances orders and calls `applyCropWorkOrderCompletion` (`engine/scheduler/index.ts:2495`). Night passes settle wear, weather and quality.
6. **Observation.** `get_field_status` (seedbed, planter factors via establishment block), `get_action_capacity`, work-order status and dig-check verification.
7. **Ledger / NAV.** Seed expense, fuel/wear, labour and contractor costs post through `postLedgerEntry`; machinery condition feeds NAV.
8. **Invariants.** Work-order/machine/operator coupling and non-negative amounts are checked by the invariant hub.

## Source-verified specifics

- Best practice is priced: prepared seedbed (+8% only in the same year), correct depth (2 in), 40-150 psi downforce, calibrated planter, correct plate/meter, precision meter, pre-sowing roll inside 5 days, mulch before tillage, and scouting before spraying.
- Worst practice is priced: wet/frozen seedbed (trafficability refusal), depth/downforce error, overdue calibration, wrong plate, expired chemistry, REI violation (recorded illness), bloom insecticide next to foraging hives (0.88), and till on no-till (hard refusal).
- The 33,500 seeds/ac rate is the live planting rate; 53 L/ha is a provenance-only FS25 reference. The 0.955 final-stand fraction is published and used in the seed-population acceptance band, but not in realized yield population.

## Gaps

- **F-04 (Medium).** `typical_final_stand_fraction` not applied outside canola.
- **F-17 (Low).** The prompt's "mulch ... consumed at harvest" is wrong; the live bonus is applied at planting completion (`crop-completion.ts:977-1000`).
- **F-19 (Low).** The 53 L/ha figure is not used for planting cost or population.
