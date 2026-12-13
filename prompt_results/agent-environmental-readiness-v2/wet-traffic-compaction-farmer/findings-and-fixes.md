# Findings and fixes

Severity-ranked findings for the wet-traffic compaction lens. All are source-verified against
current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0, High 0,
Medium 8, Low 4 (12)**.

## Medium

### C1 - The compaction "wet" threshold sits above the trafficability ceiling
Where: `soil-grading.ts#compactionUplift`, `crop-operations.ts#compactionAfterPass`,
`soil.ts#TRAFFICABILITY_MAX_WFPS` (0.75) / `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`
(0.85).
Why: the wet terms require WFPS > 0.85, but a field is already untrafficable at WFPS 0.75 or
PAW 0.85. A forced pass on wet-but-below-0.85 ground is priced dry (0.04 weight term, no wet
base, no +0.15).
Fix: key the wet terms on the trafficability limit (or PAW-based wetness), or publish why the
bands differ.

### C2 - Zoned tillage commits never write compaction
Where: `scheduler/zone-commit.ts#applyProportionalFieldEffect` (till case has no compaction),
vs `crop-operations.ts` whole-field till.
Why: on the default zoned field a zoned till pass neither adds nor relieves compaction; only a
whole-field till does. Planting is unaffected because it uses the whole-field hook.
Fix: apply the same `compactionAfterPass`/retention model proportionally per committed zone.

### C3 - Stone pick and mulch use static saturation
Where: `crop-operations.ts` (`field.soil.saturation > 0.85` for `stone_pick` and `mulch`).
Why: live WFPS is ignored, so stored water below saturation earns no wet penalty (the
prompt's caveat, still true for these operations).
Fix: use `dynamicWaterFilledPoreSpace(field.soil)` like the till/plant paths.

### C4 - Unconditional nightly compaction relief
Where: `agronomy.ts` (`compaction × 0.999` on every non-saturated Night).
Why: ~30% per year decays for free regardless of freeze-thaw, temperature or biology, so
compaction is not permanent until relief is earned; the decay is invisible to the agent.
Fix: gate on a real freeze-thaw/biological condition, publish the projected decay, or remove it.

### C5 - Compaction does not degrade trafficability
Where: `soil.ts#soilTrafficabilityReason` (reads PAW/WFPS only).
Why: the lens says compaction degrades trafficability, but a compacted field is exactly as drivable
as a loose one.
Fix: tighten the trafficability allowance as compaction rises.

### C6 - Compaction does not reduce infiltration in the scalar soil-water path
Where: `soil.ts#updateSoilWithFlux` (texture `infiltrationCapacityMm`) vs
`spatial/kernels.ts#waterCellTick` (`infiltration *= 1 - 0.5 × compaction01`).
Why: only the grid raster penalizes infiltration; the scalar path that feeds field moisture,
trafficability and work windows does not.
Fix: apply a compaction-adjusted infiltration capacity in the scalar path.

### C7 - No compaction projection at decision time
Where: `registry/observability.ts` (`get_field_status`), `registry-work-orders.ts`
(`trafficOverride` response).
Why: the current compaction is shown but not the uplift or yield factor of a planned wet pass,
so the "wait vs force" decision has no numbers.
Fix: project `wetBase`, `uplift`, resulting compaction and `compactionYieldFactor` for the bound
implement.

### C8 - Only soil-engaging passes compact
Where: compaction writes exist only in `crop-operations.ts` (till, stone_pick, mulch) and
`crop-completion.ts` (plant).
Why: harvest, spray, fertilize and haul passes - including the heaviest combine/truck traffic -
add no compaction even when forced onto wet ground. This matches the prompt's tillage/planting
verification scope but leaves the most damaging traffic unmodeled.
Fix: charge a bounded traffic compaction for machine passes, especially when `trafficOverride`
is set.

## Low

### L1 - `soil.ts#compactionFactor` is dead
The exported bulk-density helper has no caller. Fix: wire it into soil init/reporting or remove it.

### L2 - Compaction writes are unattributed
No notice or order stamp records which pass added or relieved compaction. Fix: emit a
`COMPACTION_ADDED`/`RELIEVED` notice with delta, implement and wetness.

### L3 - Deep-rip relief and freeze-thaw are opaque
The deep relief is one-shot per order with no recorded amount, and the Night relief is not
weather-gated. Fix: record relief on the order/field and gate the decay.

### L4 - No compaction-only paired lens
`compaction_stone` changes compaction and stone together; `PAIRED_ENVIRONMENTAL_LENSES` has no
compaction entry. Fix: add a compaction-only pair.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 8 | C1-C8 |
| Low | 4 | L1-L4 |
