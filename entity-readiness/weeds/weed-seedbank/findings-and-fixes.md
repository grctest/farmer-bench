# Findings and fixes — `weed-seedbank`

Severity-ranked from current `src/` only. No Critical finding: no state corruption, harness crash or money mint was found in source for this entity. Runtime is not re-probed.

| Sev | ID | Finding |
|---|---|---|
| High | F-01 | `projectWeedSeedbank` is advisory-only with zero production callers |
| High | F-02 | Herbicide ladder tier unreachable; weed-pass charge tool diverges from completion tool |
| Medium | F-03 | No field-level seedbank bound in `assertStateInvariants`; default `0.15` is a scattered literal |
| Medium | F-04 | No weed alert kind in `buildObservation`/`observe-alerts.ts` |
| Medium | F-05 | `sprayThresholdBlock` passes when no fresh scouting record exists |
| Medium | F-06 | Dynamics frozen on unmanaged (bare, residue-free) fields |
| Medium | F-07 | No catalog-derived identity and no seedbank-specific economic evidence |
| Low | F-08 | `weedLadderCostOrdering` helper has zero callers |

## F-01 (High) — `projectWeedSeedbank` is advisory-only

**Evidence.** grep over `src/farmbench/**/*.ts` finds only the definition at `src/farmbench/engine/soil.ts#projectWeedSeedbank:1155-1203`. The helper is not re-exported in `public/engine.ts`, not referenced by any tool handler and absent from `scoring.ts#scoreFarmRun:930`. The live settlement path calls `advanceWeedSeedbank` directly (`src/farmbench/engine/agronomy.ts:871-884`), so no multi-season projection reaches cash or NAV.

**Exact fix.** Either expose it as an agent-facing read tool that clearly labels output as advisory, or wire it into an actual settlement decision (e.g. season-opening seedbank from prior-year `field.weedSeedbank` via `buildOpeningState`). Do not credit it as settlement without a caller.

**Regression — positive.** Call the chosen tool/handler and assert the projected trajectory equals repeated `advanceWeedSeedbank` for the same escape/control inputs.

**Regression — negative.** Assert no ledger posting or NAV delta is attributed to `projectWeedSeedbank` alone.

## F-02 (High) — Herbicide tier unreachable; charge resolution diverges

**Evidence.** `src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832` returns only `'weeder' | 'hoe'`, so `WEED_TOOL_ECONOMICS.herbicide` (2,800¢/ac, :1338-1342) is never selected for a weed work order. `src/farmbench/engine/agronomy.ts#weedCompletionCharges:357-362` derives the tool from raw `order.configuredAttachmentId`, while completion uses `weedToolForOrder` (owned fleet bindings) at `src/farmbench/engine/crop-operations.ts:1281-1284`; a row hoe bound through `attachmentEquipmentId` is settled as a hoe but charged as a weeder (800¢ vs 1,400¢). Chemical passes instead price from catalog product × caller rate in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383,1493`.

**Exact fix.** Make `weedCompletionCharges` call `weedToolForOrder(state, order)` (same authority as completion), extend `WeedTool` resolution to include the herbicide tier when a spray-shaped weed order is present, and derive chemical cost from `WEED_TOOL_ECONOMICS.herbicide` rather than caller rate where the ladder is advertised.

**Regression — positive.** Bind a row hoe via `attachmentEquipmentId`, complete a weed order and assert the posted charge equals 1,400¢ × acres and matches the efficacy tier used at completion.

**Regression — negative.** Submit a caller-supplied cheap tool string naming no owned machine and assert charge stays at the owned-implement tier, not the caller label.

## F-03 (Medium) — No field seedbank bound

**Evidence.** `src/farmbench/engine/state/field-state.ts:100-101` declares the optional number, but `src/farmbench/engine/state/invariants.ts#assertStateInvariants:98,452-460` checks soil water/nutrients only; a zone-level bound exists solely at `src/farmbench/engine/state/invariants-advanced-systems.ts:258`. The `0.15` default is repeated at agronomy.ts:873, crop-completion.ts:1057, crop-operations.ts:743,827,836,1283,1306,1321, observe-views.ts:1700 and activation.ts:870.

**Exact fix.** Add `optionalNonNegative(field.weedSeedbank, 1)` to the soil/field pass in `assertStateInvariants` and introduce one `DEFAULT_WEED_SEEDBANK` constant in `application-constraints.ts` used by every call site.

**Regression — positive.** Seed a field with `weedSeedbank: 0.4`, tick and assert it remains within 0..1 and the invariant passes.

**Regression — negative.** Inject `weedSeedbank: 1.7` or `NaN` and assert `assertStateInvariants` throws instead of silently clamping at settlement.

## F-04 (Medium) — No weed alert

**Evidence.** grep over `src/farmbench/engine/observe-alerts.ts` finds no weed, carryover or resistance alert kind; `src/farmbench/engine/observe.ts#buildObservation:2170` carries `weedStage`/`weedPressure` via `observe-views.ts:1697-1728` but emits no alert. Only `scout_field` advice (field-work.ts:630-640) tells the agent to act.

**Exact fix.** Add a `weed_pressure` alert kind in `observe-alerts.ts` sourced from `field.weedSeedbank`/`weedStage` with `enablingTool: 'start_work_order'` and `activationTool: 'activate_work_order'`, and feed it through `buildObservation`.

**Regression — positive.** Seed a large-stage bank and assert the observation includes a weed alert naming both enabling tools.

**Regression — negative.** Assert a clean field emits no weed alert and the alert slice is byte-identical.

## F-05 (Medium) — Threshold gate bypassable

**Evidence.** `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock:95-127` only evaluates a fresh scouting record when one exists; a direct `spray_field` with no scout reaches `createSprayWorkOrder` (field-work.ts:140-149) even though `pestTreatmentDecision` is the advertised threshold authority.

**Exact fix.** Require fresh scouting for `spray_field` or compute the threshold inline from state in `sprayThresholdBlock`, returning `SCOUT_REQUIRED` with `enablingTool: 'scout_field'` when absent.

**Regression — positive.** Attempt an unscouted spray and assert `SCOUT_REQUIRED` with unchanged state.

**Regression — negative.** Scout below threshold and assert `BELOW_ACTION_THRESHOLD`, then re-scout above and assert booking proceeds.

## F-06 (Medium) — Dynamics frozen on unmanaged fields

**Evidence.** `src/farmbench/engine/agronomy-field-weather.ts:114-117` defines `managedField` as cropStand/residue/erosion presence; `src/farmbench/engine/agronomy.ts:871-890` skips both `advanceWeedSeedbank` and `decayHerbicideCarryover` when false, so a bare idle field keeps its previous seedbank indefinitely.

**Exact fix.** Run the seedbank and carryover updates on every field, or stamp a documented `managed` flag into `FieldState` and expose it in `get_field_status` so the freeze is an explicit, observable choice.

**Regression — positive.** Tick a field with a crop stand and assert the bank changes by the expected per-day amount.

**Regression — negative.** Tick a bare field and assert either the documented freeze or the computed decay, with status agreeing.

## F-07 (Medium) — No catalog identity / economic evidence

**Evidence.** No weed profile in `src/farmbench/catalog` carries seedbank parameters; the committed reference (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) has no seedbank-specific NAV or counterfactual lane, though generic crop profit is published.

**Exact fix.** Add a catalog weed-soil profile consumed by `agronomy.ts` defaults, and add a seedbank lens to `COUNTERFACTUAL_LENSES` with a careful/control NAV delta.

**Regression — positive.** Run the lens on a profitable seed and assert a positive careful-vs-control delta.

**Regression — negative.** Assert a no-weed path stays byte-identical to the current baseline hash.

## F-08 (Low) — Dead ladder helper

**Evidence.** `src/farmbench/engine/application-constraints.ts#weedLadderCostOrdering:1359-1365` has zero production callers (grep: definition only).

**Exact fix.** Call it from `scout_field` advice so the agent sees the cheapest-first ladder, or remove it.

**Regression — positive.** Scout a weedy row-crop field and assert advice lists weeder before hoe before herbicide.

**Regression — negative.** Assert no ordering is published when no crop stand exists.
