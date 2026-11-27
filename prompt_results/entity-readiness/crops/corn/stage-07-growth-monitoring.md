# Stage 7 — Growth and monitoring

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Stand creation, stage
advance, GDD, predicted flowering and the stage-gated quality product are live and
published.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `createCropStand` opens planted stand with flowering prediction | S | `engine/phenology.ts#createCropStand:202`, `#predictedFloweringDayFor:13,227` |
| `gddForDay` / `stageForGdd` advance the stand | S | `phenology.ts#gddForDay:254`, `#stageForGdd:280` |
| `effectiveGddForDay`, `vernalizationProgress`, `photoperiodFactor` gate thermal advance | S | `phenology.ts` + `agronomy.ts#createAgronomySystem` (`lat.md/crops.md:17`) |
| `dailyQualityProduct` is stage-gated | S | `phenology.ts#dailyQualityProduct` (`lat.md/crops.md:17`) |
| `get_field_status` publishes population, stage, flowering, water/N stress, next tool | S | `tools/registry/observability.ts:295-357`; `engine/observe.ts#buildObservation:1669` |

## Full trace

- **Public tool / action + schema.** `get_field_status` (observe, `*`, paginated)
  at `tools/registry/observability.ts:182-376`; `get_observation` via `observe.ts`;
  `advance_one_day` / `end_phase` in the clock group. Registered once in
  `tools/registry.ts#TOOL_REGISTRY:380`; schemas projected at `:586`; argument aliases
  normalized at `tools/registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** `phase:'*'`, no domain prerequisite →
  reachable from the opening state (`registry.ts#availableToolsForState:498`). Reflection
  window still offers memory/end_day/reflect (`registry.ts:446-450`).
- **Handler.** `getFieldStatus.invoke` maps `field.cropStand` and `field.gddAccrued`
  (`observability.ts:311-317`), adds `establishmentBlockFor`, `predictedHarvestMoistureFor`
  (`:341-357`) and zone detail (`:378`). `buildObservation` assembles alerts, deadlines,
  notices and the four-slot opportunity list (`observe.ts#buildObservation:1669`;
  `profit-opportunities.ts#visibleProfitOpportunities`).
- **Engine mutation.** `createCropStand:202` seeds the stand; `gddForDay:254` and
  `stageForGdd:280` move planted→emergence→vegetative→flowering→grain_fill→mature;
  `agronomy.ts:1280-1319` writes `waterStressKyStage`, `etDeficitFactor`,
  `floweringHotDays`, `infectionPressure` and quality channels onto the stand; Night
  update at `agronomy.ts:1363-1366`. `vernalizationProgress` is neutral for corn (catalog
  `vernalization_included:false`, `corn.json:9`).
- **Scheduler / Night caller.** `engine/tick.ts#runTick:80` runs the agronomy system each
  tick; Night stored-quality and soil flux run in the same pass; `runNightDomainPasses`
  (`labor-system.ts`) covers owner-only farms.
- **Persisted state + invariants.** `field.cropStand` (stage, GDD, predicted flowering,
  stress readouts), `field.gddAccrued` (`state/field-state.ts`); invariants guard stand
  bounds via `invariants.ts#assertStateInvariants:89`.
- **Observation / alert.** `predictedFloweringDay` (`:303`) lets an agent plan heat/spray;
  `waterStressKyStage`/`etDeficitFactor` (`:304-305`) expose stress; `crewHint`,
  `pendingInputs`, proposed-order alerts and `lockedUntilPhase` codes provide recovery
  (`lat.md/tools.md:19-24`).
- **Ledger / NAV settlement.** Growing-crop NAV uses
  `engine/crop-valuation.ts#growingCropValueCents` over the persisted stand quality;
  `scoring.ts#scoreFarmRun:813` includes standing crops. No cash posts during growth.
- **Exact symbols.** `phenology.ts:13,202,227,254,280`; `agronomy.ts:1280-1319,1363`;
  `observability.ts:182-376,378`; `observe.ts:1669`; `tick.ts:80`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable+recoverable ✓ ·
Settled+durable ✓ (stand persists across ticks/year boundary) · Repeatable+economical —
not runtime-probed.
