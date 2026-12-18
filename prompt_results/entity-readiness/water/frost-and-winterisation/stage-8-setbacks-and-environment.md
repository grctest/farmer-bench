# Stage 8 — Setbacks and environmental gates

Verdict: **Partially functional** [source-verified]. `fieldWaterSetbackCheck` is consumed at both order time (gate) and settlement (0.7 efficacy), and third breaches escalate through the neighbour-complaint path. `fieldWaterBudgetView` is correctly a read-only advisory reader on `get_field_status`. The capability to *record* setback distances is not expressible in the provider schema (FW-07, Low).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | `set_field_setbacks` registered (`water.ts:595`) but its distance arguments are absent from the provider schema (FW-07). |
| Reachable | Pass | Distances default from parcel catalog features (`fieldSetbackDistancesFromFeatures`, `water-rights.ts:1503`). |
| Executed | Pass | `assertIrrigationOrderGates` calls `fieldWaterSetbackCheck` at booking (`:79-90`); `applyIrrigateCompletion` calls it at settlement (`water-rights.ts:1876-1887`). |
| Effective | Pass | `efficacyFactor = 0.7` on breach multiplies `deliveryFactor`, reducing effective soil water; third breach calls `recordViolation('community_complaint')`. |
| Observable/recoverable | Pass | `setbackBreach`, `setbackUnknown`, `warnings[]` on the order result; PIVOT/overapplication notices. |
| Settled/durable | Pass | Violation record feeds Night `communityComplaintsNight`; no cash posts from a breach itself. |
| Repeatable/economical | Pass (static) | Idempotent ids for notices; breach counted from completed irrigation orders in the same crop year. |

## Complete trace

- **Public tool/action & schema**: `set_field_setbacks` (`tools/registry/water.ts:593-711`, no hand-written `inputSchema`); `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` all pass through `assertIrrigationOrderGates`.
- **Registration/availability**: `water.ts:113` (`waterToolEntries`), phase `M/A/E` for `set_field_setbacks`.
- **Handler**: `set_field_setbacks` validates numeric distances and `waterClass`/`permanentVegetatedBufferFt`, calls `withFieldSetbacks` (bounded to `MAX_FIELD_SETBACK_M = 1000`), and persists them on the field.
- **Engine mutation**: `fieldWaterSetbackCheck` (`water-rights.ts:1456-1492`): well `<30 m` & `>15 mm`, water `<10 m` & `>20 mm`, house `<15 m` & `>25 mm` → `breach`, `efficacyFactor 0.7`, specific warning strings. At settlement this factor enters `deliveryFactor` (`:1888-1889`) and thus `effectiveMm`/`targetWater`.
- **Scheduler/Night caller**: escalation at `field-work-irrigation-gates.ts:91-121` counts prior completed irrigation orders with a setback breach; `>= 3` calls `recordViolation({ kind: 'community_complaint', fieldId })`, which Night's `communityComplaintsNight` consumes (`finance-night.md:11-15`, `finance/lifecycle-night.ts`).
- **Persisted state/invariants**: `field.distanceToWaterM/WellM/HouseM`, `field.waterClass`, `field.permanentVegetatedBufferFt`; bounded + validated at `set_field_setbacks` and `withFieldSetbacks`.
- **Observation/alert**: `get_field_status` exposes `fieldWaterBudgetView` (`observability.ts:635`) — a pure read; `nextRejectionCode` from a 1 mm feasibility probe in `observe-alerts.ts#fieldDecisionProjection`; setback warnings on the order result.
- **Ledger/NAV settlement**: efficacy loss changes soil water → ET deficit → yield; no separate setback ledger posting. Complaint escalation may affect neighbour standing priced by `scoring.ts#environmentalQualityBreakdown`.
- **Exact symbols**: `water-rights.ts#fieldWaterSetbackCheck`, `#boundedFieldSetback`, `#fieldSetbackDistancesFromFeatures`, `#withFieldSetbacks`, `#fieldWaterBudgetView`, `#WaterPriorityAdvisory`; `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`.
- **Evidence class**: source-verified.

## Notes

- **FW-07 (Low)**: `set_field_setbacks` has no `TOOL_ARG_KEYS_BY_NAME` entry and no hand-written `inputSchema`; `COMMON_TOOL_ARG_KEYS` omits the three distance keys, so `fallbackInputSchema` cannot declare them even though dispatch validation accepts them via `ALL_TOOL_ARG_KEYS`. Fix/regressions in `findings-and-fixes.md`.
- `waterSetbackGate` in `engine/community.ts:916` is a separate spray/drift-adjacency gate; it is not the irrigation setback authority and is not claimed as one here.
- `fieldWaterBudgetView` is read-only and explicitly advisory: its `winterisation` block is derived state, and the doc (`land-water.md:73`) says it never writes state — **confirmed**.
