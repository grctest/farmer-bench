# Stage 3 — Close-out action

**Verdict: works via `winterise_irrigation`; the prompt-named `servicePivot` does not winterise.** **[source-verified]**

**Design intent.** `lat.md/land-water.md#Water operations` describes `servicePivot` as uniformity maintenance; `#Irrigation hazards and frost` describes the priced close-out separately. The prompt conflates them; source does not.

**Current source trace.**
- `tools/registry/field-work.ts#winterise_irrigation` (~260) dispatches `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859-2008`): validates the field, requires `hasIrrigationSystem`, refuses `NO_IRRIGATION_SYSTEM` / `ALREADY_CONTAINED` / `INSUFFICIENT_FUNDS`, posts one balanced 6,000-cent ledger entry, then either activates a machine+operator work order or directly completes via `#applyWinteriseCompletion`.
- `water-operations.ts#servicePivot` (504-538) only debits `PIVOT_SERVICE_COST_CENTS`, raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN`, and never writes `winterisedYearIndex`/`winterisedDay`. It is exposed through `tools/registry/water-operations.ts` (~129).
- Both `winterise_irrigation` and `manage_water_ops` have fallback schema keys. **[committed-artifact]**

**Runtime probe.** Not run for the stateful tool (needs a `FarmState` fixture); helper status behavior probed in stage 2. **[source-verified]** for the tool wiring.

**What works / gaps.** Real state mutation plus settlement, with a no-machine path so an owner-only farm can close out. Gap: an agent following the prompt literally pays for uniformity and stays exposed to a burst — an agentic naming trap. Secondary: a tracked `pivotUniformityPct` alone makes a field "irrigated" via `hasIrrigationSystem:821`, even with no water right.

**Fix (Medium).** Add a `winterise` action to `manage_water_ops` delegating to `createWinteriseIrrigationWorkOrder`, or state in the `servicePivot`/`manage_water_ops` tool description that it does not winterise and name `winterise_irrigation` as the enabling tool.
