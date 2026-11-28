# Stage 8 — Evidence and settlement

Final verdict on capacity rebinding.

## Intent (docs)

`lat.md/scheduler.md#Capacity`, `lat.md/machinery-labor.md#Contractor capacity`.

## Evidence assembled

- **[source-verified]** live chains: `capacityResourcesForState` → `scheduler/index.ts:620,1854`, `dispatcher.ts:392,1421`, `observe-views.ts:1352,3134`; `phaseCapacity` → `index.ts:695,1855`.
- **[runtime-probed]** seed-1 helper runs: base `machines:4` + one owned tractor → `machines:1` (F1 fixed); injured owner with base multiplier 1 → multiplier 1 instead of 0 (F2); `crew:1` despite base `crew:2` (F3).
- **[committed-artifact]** `d65e9624` (2026-11-28 00:33) replaced `Math.max(base.machines, serviceable.length)` with the state-first expression.
- No full dispatcher transcript (`bun` unavailable).

## Verdict

**The headline guarantee holds.** Machine/crew/truck purchases rebind slots from live state. Two residual configuration findings (F2 Medium, F3 Low) plus stale `lat.md` wording about the default being a "floor".
