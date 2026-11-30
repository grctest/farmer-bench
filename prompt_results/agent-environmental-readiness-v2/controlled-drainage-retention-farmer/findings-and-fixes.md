# Findings and fixes — controlled-drainage-retention-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### Medium — Blocked outlet uses a fixed 0.25 derate (no aging) [source-verified]
controlledDrainageRetention returns a static derate for a blocked outlet rather than a share that grows with consecutive days blocked, so the promised 'growing share of rainfall retained' is only partly modelled.

**Fix:** Track consecutive blocked days in field drainage state and scale the retention share monotonically toward a published ceiling from that count.

**Positive regression:** A field blocked for several days retains more rain and reopens later than one blocked for a day.

**Negative regression:** An open outlet retains nothing; a forged blocked flag cannot change physics without persisted state.

### Low — Derived retention fraction is unpublished [source-verified]
The field readout exposes outlet mode/blocked flag/coefficient/trafficability but not the derived retention fraction the weather tick applies, so the agent cannot see how much rain was held back.

**Fix:** Publish controlledDrainageRetention and consecutive-blocked-days in the field status row with an enabling tool.

**Positive regression:** Status retention matches the value consumed at agronomy-field-weather.ts:282.

**Negative regression:** An open outlet reports zero retention; no stale value is cached.

### Medium — No paired open-outlet counterfactual lens [source-verified]
No controlled-drainage-retention-farmer lens exists in the runner drivers/baseline artifact, so the work-window and yield cost of a wet spell under a blocked outlet is unproven.

**Fix:** Add a paired cropLens comparing blocked versus open outlets through the same seeded wet spell, asserting work-window loss and NAV delta.

**Positive regression:** The open-outlet arm reopens sooner and earns more than the blocked arm.

**Negative regression:** The blocked arm pays a bounded cost; lens id drift fails loudly.

## Resolved since the prior audit

- **Retention not consumed / coefficient ignores management / tools do not mutate — RESOLVED.** agronomy-field-weather.ts:282 consumes water-operations.ts#controlledDrainageRetention; tile-drainage.ts#effectiveDrainageCoefficientMmPerDay honours all outlet modes; tools/registry/water-operations.ts mutates persisted state. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- water-operations.ts#controlledDrainageRetention (consumed agronomy-field-weather.ts:282) **[source-verified]**
- tile-drainage.ts#effectiveDrainageCoefficientMmPerDay, #drainageTrafficabilityGain (:368), #tileDrainageForSoilWater **[source-verified]**
- agronomy-field-weather.ts#blowoutProbabilityForField (:69); work-windows.ts; tools/registry/water-operations.ts **[source-verified]**
- soil.ts#coverFractionForField; scoring.ts#computeNav **[source-verified]**

