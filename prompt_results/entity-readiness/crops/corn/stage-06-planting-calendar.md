# Stage 6 — Planting calendar: right, too early, too late

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Window, optimum, RMA
deadline, calibrated soil-temp and yield curves, crusting/replant and void factor are live
and consumed at settlement; replant rebinds resources through a work order.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Full window Apr 15 – Jun 5; optimum Apr 25 – May 20 | S | `catalog/data/crops/corn.json:11-31` |
| `PLANTING_SLOPES` + `plantingDateYieldFactor`/`calibratedPlantingYieldFactor` | S | `timing-curves.ts#PLANTING_SLOPES:34`, `#calibratedPlantingYieldFactor:315` |
| RMA final day 151 / `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR = 0.7` | S | `timing-curves.ts#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:813-822`; `crop-completion.ts:508-513` |
| Soil-temp gate 10 °C, `soilTemperatureGate`/`calibratedPlantingSoilTempGate` | S | `timing-curves.ts#calibratedPlantingSoilTempGate:335`; `crop-zones.ts:328-330` |
| Too-early cold soil → crusting/stand kill/replant cost | S | `timing-curves.ts#crustingEmergenceLossFraction:363`, `#replantTriggered:425`; `crop-zones.ts:1287,1309` |
| Replant work order rebinds seed/labour/machine | S | `tools/registry-work-order-planting.ts#seedLotPlantingEligibility:740`, activation `:355` |

## Full trace

- **Public tool / action + schema.** `plant_field` / `replant_field` with `cropId`,
  `fieldId`, `plantingDay`, `soilTempC`, `contractId`, `zoneId` keys; registered once in
  `tools/registry.ts#TOOL_REGISTRY:380` via `tools/registry-work-order-planting.ts` and
  `tools/registry-work-orders.ts`. Schema keys come from hand-written schemas plus
  `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:574`; validation at
  `runner/tool-validation.ts#validateToolArgs:39`; invocation at
  `runner/dispatcher.ts#invokeTool:798`.
- **Registration / availability predicate.** `availableToolsForState:498` gates by phase
  and enabling state; `providerVisibleTools:520` hides placeholders. Planting is in the
  field_work domain with capacity binding, so a correct agent reaches it from the opening
  state once seed/inputs are on hand (`lat.md/tools.md:23` `pendingInputs`).
- **Handler.** `tools/registry-work-order-planting.ts` checks
  `calibratedPlantingSoilTempGate` / `soilTemperatureGate` (`:328-330`), computes
  `germinationFactor` (`:928`), `rankVarietiesCanonical` (`:1091`), IP seed gate (`:821`),
  and `seedLotPlantingEligibility` (`:740`). Zoned variants repeat at `:1266-1272`.
  `maybeActivateCropWorkOrder` keeps a proposal with `enablingTool` when resources cannot
  bind (`lat.md/tool-domains.md:29`).
- **Engine mutation.** `engine/phenology.ts#createCropStand:202` opens the stand with
  `predictedFloweringDay` (`:227`); `crop-completion.ts#applyCropWorkOrderCompletion`
  applies `plantingDateYieldFactor`/`calibratedPlantingYieldFactor`, crusting/replant
  effects and `finalPlantingCoverage` (`:508-513`) into `stand.cumulativeQuality`.
  `crustingEmergenceLossFraction` and `replantTriggered` are applied in
  `crop-zones.ts:1287,1309`.
- **Scheduler / Night caller.** `engine/scheduler/index.ts#createSchedulerSystem`
  executes queued plant/replant orders with machine/operator binding; Night stand advance
  runs in agronomy (`tick.ts#runTick:80`, `agronomy.ts:1280-1319`). Insurance
  prevented-planting uses the same `finalPlantingCoverage` curve
  (`engine/non-crop-insurance.ts`, `lat.md/agent-readiness.md:23`).
- **Persisted state + invariants.** `field.cropStand.{stage,gdd,predictedFloweringDay,
  crustLossPct,emergedPlantsPerAcre,replantRecommended}`, `workOrders`
  (`state/field-state.ts`, `scheduler/work-orders.ts`); `assertStateInvariants:89`,
  `assertCoverageInvariants`.
- **Observation / alert.** `get_field_status` publishes `soilTempC`, `crustLossPct`,
  `emergedPlantsPerAcre`, `replantRecommended`, `fieldHistory`, `predictedFloweringDay`
  (`observability.ts:255,295-303`); `buildObservation` carries deadlines and enabling
  tools (`observe.ts#buildObservation:1669`).
- **Ledger / NAV settlement.** Seed purchase posts via `ledger.ts#postLedgerEntry:132`;
  replant books new seed/labour/fuel through the work-order path (no notice-only replay);
  late/voided planting reduces persisted quality → lower grade and sale cash at stages 9–10.
- **Exact symbols.** `timing-curves.ts:34,315,335,363,425,782,813`;
  `crop-completion.ts:508-513`; `crop-zones.ts:328-330,1287,1309`;
  `registry-work-order-planting.ts:740,821,928,1091,1272`; `phenology.ts:202,227`.

## Gate assessment

Exposed ✓ · Reachable ✓ (inputs + capacity) · Executed ✓ (work-order path) · Effective ✓ ·
Observable+recoverable ✓ · Settled+durable ✓ · Repeatable+economical — not runtime-probed.
