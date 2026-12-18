# Stage 3 — Best and worst field conditions (`till` trafficability, mud, frost)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

Best tillage is into a field at workable moisture; the worst is a waterlogged, crusted or frozen field where chiselling smears soil, amplifies compaction or is impossible. `machineGrounded`/`GROUNDED_CONDITION` and trafficability gates refuse a wet or frozen `till` order, while `weatherWearMultiplier` mud ×2.5, frozen ×1.6 and forced ×1.5 apply when work is forced; the agent sees moisture and trafficability before committing.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Field observation publishes `trafficable`, moisture, soil temperature and `nextEnablingTool`; `workWindowGate` publishes `TRAFFICABILITY`/`LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`OK` | `engine/observe.ts#FieldObservation` L1037–1041; `engine/work-windows.ts#assessWorkWindow`, `#workWindowGate` | source-verified | Pass |
| Reachable | Scheduler refuses dispatch when `!field.trafficable && !trafficOverrideFor(order)`; `machineGrounded` below 40 pauses the order | `engine/scheduler/index.ts` L604–605, L971, L1249; `engine/machinery.ts#machineGrounded` L722 | source-verified | Pass |
| Executed | `weatherWearMultiplier` returns mud 2.5 / frozen 1.6 / forced 1.5; `terrainFuelUplift` adds 15%/5%/10%; `compactionAfterPass` adds a wet base +0.15 when WFPS > 0.85 | `machinery.ts` L179–224; `crop-operations.ts#compactionAfterPass` L448–466 | source-verified | Pass |
| Effective | Forced work on wet/frozen ground changes real condition (wear), fuel and compaction, not a label | `machinery.ts#applyMachineWear` L265–295; `crop-operations.ts` L1833–1956 | source-verified | Pass |
| Observable | `soilTrafficabilityReason` returns `frozen` below 2 °C or `saturated` at high water; work-window notices name enabling tools | `engine/soil.ts#soilTrafficabilityReason` L466–476; `engine/work-windows.ts#workWindowAlerts` | source-verified | Pass |
| Settled | Extra wear/fuel/compaction post through the same once-keyed ledger and field-state writes | `engine/ledger.ts#postLedgerEntry`; `crop-operations.ts` L2017–2039 | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `get_field_status`, `get_observation`, `manage_work_windows` (`tools/registry/work-windows.ts#workWindowToolEntries`) expose moisture, trafficability and the next tool. `createOperationWorkOrder` accepts `trafficOverride` (a deliberate forced-work opt-in).
- **Registration / availability predicate:** work-window tools are phase `'*'`; field reads are visible in every phase. Trafficability is derived from persisted soil, not caller input.
- **Handler:** `scheduler/index.ts#workWindowGateForDispatch` L598–605 combines `field.trafficable` with `trafficOverrideFor(order)`.
- **Engine mutation:** `machinery-system.ts` L438–440 sets cold wear factor 4 vs mild 0.5; L497–523 applies `applyMachineWear` with the weather context; `crop-operations.ts#compactionAfterPass` and the till block write compaction/residue/seedbed.
- **Scheduler / Night caller:** `createSchedulerSystem` pauses an active order when the field becomes untrafficable; `carry-over.ts#autoResumeDecision` holds until a fresh window is observed.
- **Persisted state / invariants:** `field.trafficable`, `field.soil.{waterMm,saturation,temperatureC}`, `machine.condition` and `mudWorkHours`; validated by `assertStateInvariants` structural bounds.
- **Observation / alert:** `TRAFFICABILITY` with enabling `install_tile`/`manage_work_windows`; `FUEL_GELLING_RISK` and `SERVICE_DUE` notices name recovery tools.
- **Ledger / NAV:** forced-work mud/fuel uplift is charged through the scheduler's fuel posting (`postWorkOrderCosts`) and wear through the Night ledger pass; no free work.
- **Exact source symbols:** `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#MUD_WEAR_MULTIPLIER`, `#FROZEN_WEAR_MULTIPLIER`, `#FORCED_WORK_WEAR_MULTIPLIER`; `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `scheduler/index.ts#workWindowGateForDispatch`.

## Source-derived arithmetic

`weatherWearMultiplier` mud = 2.5 (`MUD_WEAR_MULTIPLIER` L163), frozen = 1.6 (L165), forced = 1.5 (`FORCED_WORK_WEAR_MULTIPLIER` L173), combined multiplicatively at L199–200. Frozen-work temperature floor is 2 °C (`machinery.ts#FROZEN_WORK_TEMPERATURE_C` L161) and `soilTrafficabilityReason` returns `frozen` for soil temperature < 2 °C. These are current-source constants, not runtime observations.

## Findings

One **Low** documentation drift: `lat.md/weather.md` L80 describes the wet trafficability threshold as "~95% field-capacity wet threshold", but current `engine/soil.ts` uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and `TRAFFICABILITY_MAX_WFPS = 0.75` (L404, L412). The live gate is source-verified; only the design-doc number is stale. Tracked as CH-TRAFFIC-DOC in [findings-and-fixes.md](findings-and-fixes.md). No source fix is required for the loop itself; the doc should be corrected by its owner (this audit does not modify `lat.md/`).

Back to the [pack index](README.md).
