# Stage 5 — Field condition and trafficability

## Verdict

**Partially functional.** Trafficability, water stress, erosion/runoff and microclimate are live
and published, but all of them are evaluated on the field's mean `soil` and a single
`field.trafficable` flag. A wet or compacted zone cannot block only its own work, and the
drainage gain is applied at the field level.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Trafficability threshold | `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` | source-verified | `0.85`; also frozen/water-filled-pore checks in `soilTrafficabilityReason` |
| Trafficability predicate | `soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified | gates spray/planting (`registry-work-orders.ts:1100`, `registry-work-order-planting.ts:921/1901`) and publish the reason |
| Live water stress | `soil.ts#waterStress` | source-verified | `agronomy.ts:1982` via `legacyWaterQuality = 1 - waterStress(soil)`; the ET-deficit path lives in `yield.ts#etDeficitYieldFactor` |
| Daily soil flux | `soil.ts#updateSoilWithFlux` | source-verified | `agronomy-field-weather.ts:313`, field-level only |
| Erosion | `soil.ts#erosionLossKgHaPerYear` | source-verified | `agronomy.ts:1541`; debits soil and persists `erosionLossKgHa` |
| P/K runoff | `soil.ts#phosphorusPotassiumRunoffKgHa` | source-verified | readout only in `observe-views.ts:5622` (computed from a soil-class slope proxy, not `runoffForField`) |
| Drainage trafficability | `tile-drainage.ts#tileReopensField`, `drainageTrafficabilityGain` | source-verified | `drainageTrafficabilityGain` is consumed inside `tile-drainage.ts`; `tileReopensField` is consumed in `agronomy.ts:1493` |
| Field trafficable flag | `agronomy.ts:1500` (`trafficable = !floodActive && (soilTrafficable || trafficOverride)`) | source-verified | written to `field.trafficable` and re-read by the scheduler |
| Microclimate | `weather.ts#microclimateForIdentity`, `protected-cultivation.ts#frostAdjustedForecastMinC`, `get_field_microclimate` | source-verified | frost gate uses the adjusted forecast (`registry-work-order-planting.ts:198`); `crop-zones.ts#microclimateForField` has **0 callers** |
| GT microclimate in field status | `observability.ts#getFieldStatus` | source-verified | microclimate is exposed on `get_field_microclimate`, not on `get_field_status` |

## End-to-end trace

- **Public tools / actions / schemas** — field-work tools with `trafficOverride` (operator force),
  `get_field_status` (with `trafficabilityReason`), `get_field_microclimate`, `get_drainage_status`.
- **Registration and availability predicate** — all phase `*` or interactive; no domain
  prerequisite.
- **Handler** — planting/spraying handler calls `soilTrafficabilityReason(field.soil)`; an
  untrafficable field is refused unless `trafficOverride` or the operator explicitly forces a
  traffic override.
- **Engine mutation** — `createAgronomySystem` computes `liveWfps`, `soilTrafficable` (soil gate
  plus `tileReopensField`) and writes `field.trafficable`; `updateSoilWithFlux` writes the water /
  nitrogen flux; `erosionLossKgHaPerYear` is persisted.
- **Scheduler / Night caller** — `scheduler/index.ts` blocks `active` orders on
  `!field.trafficable && !trafficOverrideFor(order)` (`:986`, `:1264`, `:1834`, `:1912`).
- **Persisted state and invariants** — `field.trafficable`, `field.soil`, `field.erosionLossKgHa`,
  `field.microclimate`. `assertRealismContracts` checks `yieldPotentialPct` etc.; soil fields are
  validated by core soil invariants.
- **Observation / alert** — `get_field_status` publishes `trafficabilityReason`; the field
  decision projection publishes water-work gates; `get_field_microclimate` publishes the
  frost-pocket/hail profile and local weather.
- **Ledger / NAV settlement** — no direct cash; erosion and compaction feed the soil-quality NAV
  bucket via `field.soil` and field compaction (stage 4).

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | partial — condition and trafficability are field-mean, not zone-specific |
| Observable | pass (`trafficabilityReason`, `get_field_microclimate`) |
| Settled / durable | pass |
| Repeatable / economical | not re-probed |

## Findings

- **F-04** (Medium) — zone soil water is never advanced and `zoneSoils` is not read by the
  trafficability/water-stress gate, so a wet zone cannot be gated independently.
- **F-06** (Low) — `observe-views.ts` derives the runoff slope from a soil-class heuristic instead
  of the shared `soil.ts#runoffForField`; the runoff readout can disagree with `automation.ts` and
  `observability.ts` for the same field.
- **F-07** (Low) — `get_field_status` does not publish the microclimate profile (only
  `get_field_microclimate` does) and `crop-zones.ts#microclimateForField` has no caller.

