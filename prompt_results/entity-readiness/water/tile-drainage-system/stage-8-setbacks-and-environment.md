# Stage 8 — Setbacks and environmental gates — tile drainage system

**Verdict: Fully functional.** `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach) is consumed at irrigation settlement and gated at order time, with distances derived from parcel features. `fieldWaterBudgetView` is correctly a read-only advisory reader exposed on `get_field_status`, not a settlement gate — confirmed, not assumed. Grassed-waterway sediment is live via `waterwaySedimentLossForField`. Evidence class: **source-verified**.

## Complete trace

- **Public tool/action + exact schema:** `get_field_status` (`observability.ts#observabilityToolEntries`, order 1.5, phase `'*'`, `fieldId`) exposes `fieldWaterBudget: fieldWaterBudgetView(state, field)` (`observability.ts:635`). `irrigate_field` / `schedule_irrigation` / `schedule_fertigation` pass `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:79,97`).
- **Registration & availability predicate:** reader registered once, phase `'*'`, read-only; order gate is shared by all three irrigation tools.
- **Handler:** `water-rights.ts#fieldWaterSetbackCheck:1456-1492` builds `breach`, `warnings` and `efficacyFactor` (0.7 on breach). Distances come from `fieldSetbackDistancesFromFeatures(features)` / `withFieldSetbacks`.
- **Engine mutation:** `applyIrrigateCompletion:1876-1889` folds `setback.efficacyFactor` into `deliveryFactor = stageWeight × uniformityFactor × efficacyFactor`, so a breach reduces retained soil water; `recordViolation({kind:'irrigation_allocation'})` and setback warnings are inspectable. Over-application near a source is disclosed via `IRRIGATION_OVERAPPLICATION`.
- **Scheduler/Night caller:** irrigation work-order completion via `crop-completion.ts`; no Night-only path needed for the gate.
- **Persisted state & invariants:** `field.distanceToWaterM/distanceToWellM/distanceToHouseM` (bounded by `boundedFieldSetback` ≤1,000 m), `water.rights[].usedMl`, `field.soil.waterMm`, violations/notices.
- **Observation/alert:** `fieldWaterBudgetView` publishes rights/used/remaining/capacity/drought/window/winterisation/priority advisory; `get_water_status` publishes source advisories; setback warnings in notices.
- **Ledger/NAV settlement:** setback breach changes delivered water (and therefore yield/energy against pumped volume) but never creates caller-set prices.
- **Exact source symbols:** `water-rights.ts#fieldWaterSetbackCheck#fieldSetbackDistancesFromFeatures#withFieldSetbacks#boundedFieldSetback#fieldWaterBudgetView`, `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `tools/registry/observability.ts#get_field_status`, `tile-drainage.ts#waterwaySedimentLossForField`, `agronomy.ts:1516`.

## Evidence matrix

| Gate | Status | Source evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `get_field_status` reader + irrigation tools with shared order gate | source-verified |
| Reachable | Pass | Reader phase `'*'`; order gate runs on all irrigation bookings | source-verified |
| Executed | Pass | `fieldWaterSetbackCheck` called at `applyIrrigateCompletion:1876` and at order time | source-verified |
| Effective | Pass | Breach efficacy 0.7 reduces `effectiveMm`; distances feature-derived (not caller-supplied) | source-verified |
| Observable and recoverable | Pass | Warnings, violations, over-application notice; no destructive gate | source-verified |
| Settled and durable | Pass | Rights usage and soil water persisted; reader writes nothing | source-verified |
| Repeatable and economical | Pass | Deterministic band; reader is correctly advisory-only (not mislabelled as a gate) | source-verified |

## Findings at this stage

- None. The prompt's caution against treating "a documented reader that never gates an action" as a pass was checked explicitly: `fieldWaterBudgetView` is documented as advisory and source-confirmed read-only (`water-rights.ts:2173-2244`, no writes), and it is exposed on `get_field_status` as `fieldWaterBudget`. The actual gate is `fieldWaterSetbackCheck`, which is live.

## Resolved since prior audit

- Feature-derived setback distances (`fieldSetbackDistancesFromFeatures`/`withFieldSetbacks`) confirmed current source; do not re-report as open.
