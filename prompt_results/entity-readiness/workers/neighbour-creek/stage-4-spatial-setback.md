# Stage 4: Spatial and setback interaction

**Verdict: PARTIAL.** Cedar Creek's distance and water-body flag are used by drift risk and the spray label buffer, but water setbacks have three different authorities with different distances and thresholds, and the creek-specific gate is advisory only.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Creek distance used for drift risk | PASS | `driftComplaintRisk` uses `neighbour.distanceKm` and bearing (`src/farmbench/engine/community.ts:743-781`); water body sensitivity is 1.0 (`:761-768`) | source-verified |
| Creek flagged as drift party | PASS | `neighbourIsDriftExposed` returns true for `water_body`/`waterBody` (`src/farmbench/engine/community.ts:680-699`) | source-verified |
| Spray label buffer uses creek distance | PASS | `derivedDistanceM = neighbour.distanceKm * 1000` for the nearest sensitive neighbour (`src/farmbench/tools/work-order-planning.ts:506-511`), consumed as `distanceToSensitiveM` (`src/farmbench/tools/work-order-label-checks.ts:426-427`) | source-verified |
| Creek-specific water setback gate enforced | FAIL | `waterSetbackGate` is defined (`src/farmbench/engine/community.ts:701-740`) but its only caller is the `get_drift_risk` read (`src/farmbench/tools/registry/community.ts:1863`); it never blocks an action | source-verified |
| Single setback distance authority | FAIL | `waterSetbackGate` uses field distance first, else creek distance, threshold 30 m (`src/farmbench/engine/community.ts:727-731`); irrigation uses `fieldWaterSetbackCheck` threshold 10 m (`src/farmbench/engine/water-rights.ts:1382-1389`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts:85-106`); manure uses `field.distanceToWaterM` (`src/farmbench/tools/registry/manure.ts:553-571`) | source-verified |

## Trace

- Public tool/action: `get_drift_risk` (`fieldId`, `cropId`, advisory wind); spray work-order creation; irrigation/manure application.
- Registration: `get_drift_risk` in `communityToolEntries` (`src/farmbench/tools/registry/community.ts:1824-1872`).
- Handler: `waterSetbackGate` (`src/farmbench/engine/community.ts:704-740`); `fieldWaterSetbackCheck` (`src/farmbench/engine/water-rights.ts:1363-1399`).
- Engine mutation: none from the advisory gate; irrigation/manure setbacks affect application warnings/efficacy.
- Persisted state / invariants: `field.distanceToWaterM` validated non-negative (`src/farmbench/engine/state/invariants-foundation.ts:86-88`).
- Observation / alert: `waterSetback` object in `get_drift_risk` data with `WATER_SETBACK_VIOLATION` code (`src/farmbench/engine/community.ts:732-739`).
- Ledger / NAV settlement: none directly.

## Note

The 400 m creek distance is used by the spray buffer, while the 30 m creek gate is advisory and the 10 m irrigation check reads a field value. See finding NC-02.
