# Stage 10 — Interaction with the crop and enterprise served

**Status: Partially functional.** Stone removal and harvest dockage are persisted and
settled. The "ceiling justifies the pass" decision support is incomplete and the
bruise-risk projection is not observable before the order is committed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `applyFieldOperationCompletion` lowers field stone load | source-verified | `crop-operations.ts#applyFieldOperationCompletion` 1182-1206 → `stoneLoad = max(0, min(3, load) − 1)` | pass |
| Zone-aware stone removal | source-verified | `scheduler/zone-commit.ts:30,149-157` applies the same −1 per zone with proportional factor | pass |
| Downstream harvest consumes persisted stone/bruise state | source-verified | `crop-completion.ts:913-949` (`stoneBruiseDockagePct`, `soilGradingQualityFactor`), 1138-1160 (`settledValueFactor`, `(1 − stoneDockage)`), 1003-1019 (`rockIngestionOutcome`); `soil-grading.ts:162-188` | pass |
| `potatoBlightQuality` consumes stone/bruise | source-verified | `crop-quality.ts#potatoBlightQuality` takes *blight pressure*, not stone (`agronomy.ts:1003`); stone/bruise uses `stoneBruiseDockagePct`/`stoneQualityFactor` | **n/a — prompt conflation (SP-12)** |
| `buildObservation` shows before/after stone and bruise risk | source-verified | `FieldObservation.stoneLoad` only (`observe.ts:527`); no bruise-risk field; no projected after value | partial (SP-10) |
| Below-ceiling pass consequence-free or explicitly refused | source-verified | no ceiling table or refusal; `stone_pick` on `stoneLoad === 0` is a no-op **except** the young-stand −3% yield trample (`crop-operations.ts:1188-1203`) | partial (SP-10) |
| Effect survives `runTick` to harvest | source-verified | `tick.ts:99-105` runs scheduler → agronomy → machinery → finance → invariants with `runTick` validation; field state persisted between ticks | pass |

## Full trace

- **Public tool/action + exact schema.** `start_work_order` with `operation:
  'stone_pick'` and `fieldId`, `get_field_status`/`get_observation` (`stoneLoad`,
  `trafficabilityReason`), `harvest_field` for the downstream crop. No dedicated
  `stone_pick_field` tool exists; the generic scheduler tool is the only exposure.
- **Registration/availability.** `schedulerToolEntries` (`registry.ts:133`),
  1 entry; phase `M/A/E`. Field-work tools in `registry/field-work.ts` do not expose
  stone picking.
- **Handler.** `createOperationWorkOrder` validates the field and stores the order;
  `activate_work_order` binds machine/operator; `runScheduler` advances and on
  completion calls `applyFieldOperationCompletion` (`scheduler/index.ts:1611-1629`).
- **Engine mutation.** `field.stoneLoad` reduced by one 0..3 class; young stands lose
  3% `yieldPotentialPerAcre`. At harvest, root crops (potato, sugar beet) take a
  stone dockage and grading factor; `rockIngestionOutcome` reads `stoneLoad > 0` and
  books harvester damage/downtime (`crop-completion.ts:1306-1330`).
- **Scheduler/Night caller.** stone_pick work order completions are applied in the
  scheduler system (not Night-only); agronomy and machinery systems follow in the
  canonical tick (`tick.ts:26-43`).
- **Persisted state + invariants.** `field.stoneLoad` is an integer 0..3
  (`invariants-foundation.ts:57-61`); `FieldObservation` publishes it; NAV
  environmental adjustment reads it (`scoring.ts:348`).
- **Observation/alert.** `get_field_status` and `observe-views.ts:1313` show stone
  load; `registry-work-order-planting.ts:144-147` emits a `stone_load:*:pick_before_lifting`
  **warning** at planting, not a ceiling refusal or a bruise-risk projection.
- **Ledger/NAV settlement.** harvest lot quantity `* (1 − stoneDockage)` and unit
  value `* gradingFactor` (`crop-completion.ts:1152-1184`); rock damage posts a
  `stones.damage` ledger entry (`crop-completion.ts:1306-1330`); NAV stone adjustment
  at `scoring.ts:348`.
- **Exact source symbols.** `engine/crop-operations.ts#applyFieldOperationCompletion`;
  `engine/scheduler/zone-commit.ts` stone_pick case 149; `engine/crop-completion.ts#applyCropWorkOrderCompletion`;
  `engine/soil-grading.ts#stoneBruiseDockagePct`, `#stoneQualityFactor`, `#stoneDamageProbability`, `#STONE_SENSITIVE_CROPS`;
  `engine/crop-quality.ts#potatoBlightQuality`; `engine/observe.ts#FieldObservation`;
  `engine/scoring.ts#scoreFarmRun` stone adjustment 348.
- **Evidence class.** source-verified; no runtime probe.
