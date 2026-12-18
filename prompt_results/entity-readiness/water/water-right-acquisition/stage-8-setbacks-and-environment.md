# Stage 8 — Setbacks and environmental gates

**Verdict: Fully functional** · Evidence class: **source-verified**.

`fieldWaterSetbackCheck` is consumed at order time and settlement with the published distances (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm) and 0.7 efficacy on breach. `fieldWaterBudgetView` is an advisory reader with a live caller, not an orphan. Bounded setback producers feed the acquisition/settlement gate — WF-02 is resolved.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Setback thresholds + 0.7 efficacy | `water-rights.ts#fieldWaterSetbackCheck:1456-1492` | source-verified |
| Consumed at settlement | `water-rights.ts#applyIrrigateCompletion:1876-1889` | source-verified |
| Consumed at order time + escalation | `field-work-irrigation-gates.ts:79-125` | source-verified |
| Bounded feature distances and writer | `water-rights.ts#fieldSetbackDistancesFromFeatures:1503`, `#withFieldSetbacks:1518`, `#boundedFieldSetback:1496` | source-verified |
| `set_field_setbacks` tool persists distances | `tools/registry/water.ts:595-709` | source-verified |
| `waterSetbackGate` live | `community.ts#waterSetbackGate:916-951`; `tools/registry/community.ts:1961` | source-verified |
| `fieldWaterBudgetView` advisory reader with live caller | `water-rights.ts:2173-2257`; `tools/registry/observability.ts:635` | source-verified |

## Complete trace

- **Public tool/action + schema**: `set_field_setbacks` (water domain, `M/A/E`, optional `distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`, `waterClass`, `permanentVegetatedBufferFt`); `irrigate_field`/`schedule_irrigation` consume the distances.
- **Registration/availability**: single entry per tool; setback tool writes bounded values via `withFieldSetbacks`.
- **Handler**: `set_field_setbacks` validates numeric distances, defaults absent ones from parcel catalog features, and catches bounded-range errors as `VALIDATION_ERROR`.
- **Engine mutation**: writes `field.distanceTo*M`; settlement multiplies delivery efficacy by 0.7 on breach and records an `irrigation_allocation`/`community_complaint` violation path (3rd repeat breach escalates).
- **Scheduler/Night caller**: order-time gate warns `setback_unknown` when no distances are recorded; Night inspection lottery can price violations.
- **Persisted state/invariants**: field distance seams; bounded to [0, 1000] m.
- **Observation/alert**: order warnings `setback_breach`, `setback_unknown`, `repeat_runoff:escalated_to_neighbour_complaint`; `waterSetbackGate` reported in community status.
- **Ledger/NAV settlement**: no direct posting from the check itself; reduced efficacy changes stored soil water (and thus yield/NAV indirectly).
- **Exact source symbol**: `water-rights.ts#fieldWaterSetbackCheck`, `#withFieldSetbacks`; `tools/registry/water.ts#set_field_setbacks`; `community.ts#waterSetbackGate`.

## Finding

No open finding. The prompt's hypothetical "documented reader with no live caller" is **refuted**: `fieldWaterBudgetView` has a live caller in `get_field_status` (`observability.ts:635`).
