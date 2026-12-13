# Stage 6 - Mitigation

Question: can the agent warm, refuel or avoid cold starts, and does it change outcomes?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Winter-grade refuel is a real mitigation.** `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts:831-1030`) draws a diesel grade from the tank/pump lot, sets `winterDiesel` from the drawn lot (never the caller label), clears the stale `coldStartRiskPct` on a winter fill, and posts `fuel_expense`/`cash` (`:994-997,1016-1030`). A winter swap is allowed even on a full tank (`:938-948`).
- **Lay-up is a real mitigation.** `lay_up_machine` (`machinery-logistics.ts:1567`) records `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` and day; `layUpCoverActive`/`machineLaidUpForYear` then exempt the machine from cold-soak (`machinery-system.ts:2442-2474,2656`) and the machinery gate.
- **The capability gate refuses cold work**, so avoiding a start is enforced, with `enablingTool: 'refuel'` (`machine-capability.ts:262-291`).
- **Traffic override exists** for forced frozen-ground work, priced with extra wear and fuel (`machinery-system.ts:368-377`; `trafficOverride` in work-order effects).
- **The status tool reports the state after mitigation** (`winterDiesel`, `laidUp`, `coldStartRiskPct`, `lowFuelReserve`).

## What is broken or missing

1. **No warming option.** "Warm" is not a tool: the only mitigations are refuel (winter grade) and lay-up. There is no block heater, shed-parking by default, or start-delay action, even though `layUpStructureId` exists (`machinery-logistics.ts:1567-1600`). The prompt's "warm" action is unexposed.
2. **Lay-up cover depends on a shed structure.** `machineStormSheltered`/`layUpCoverActive` require a valid `layUpStructureId` with condition above the failure threshold; a machine laid up without a shed keeps a legacy exemption but a failed shed resumes exposure (`infrastructure-assets.ts:1461-1490`). The status does not say whether the lay-up is currently protective.
3. **Refuel mitigation is per machine and manual.** With many machines the agent must loop `refuel` per machine; there is no bulk winterisation action, and the cold-soak pass charges each machine per day.
4. **The mitigation's effect on the breakdown roll is not measurable to the agent**: winter diesel removes the risk stamp but the roll's outcome is not attributed (see [04-breakdown-hazard.md](04-breakdown-hazard.md)).

## Fixes

- Add a warming/start-assist action (or a shed-parking rule) that reduces cold-start risk for a fee, and document its effect.
- Publish `layUpProtective: boolean` (shed present, condition above threshold) in the status row.
- Offer a bulk `winterise_fleet` action that refuels all machines with winter grade (or sets a per-machine rule) and reports per-machine results.
- Attribute breakdown causes so mitigation value is observable.
