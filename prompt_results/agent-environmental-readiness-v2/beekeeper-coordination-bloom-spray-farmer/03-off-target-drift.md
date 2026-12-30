# 03 — Off-target drift

`driftOffTarget`; does drift from a neighboring spray reach adjacent hives?

## What the design says (doc-derived)

- `lat.md/compliance-trade.md` describes `driftOffTarget` sharing the tolerance `DRIFT_MIN_WIND_MPH` and `sprayDriftDecision`; a drift complaint routes through `community.ts#recordDriftComplaint` and `applySprayDriftComplaints`.
- `lat.md/community-welfare.md` publishes the 1.5 km spray-adjacent radius, the wind factor and the proximity fall-off, and states `nearestSensitiveNeighbour` targets the affected neighbour.
- The prompt requires checking whether drift from a neighbouring spray reaches adjacent hives.

## Source trace (source-verified)

- `src/farmbench/engine/application-constraints.ts#driftOffTarget` (line 480): returns `windTowardSensitive === true && windMph >= DRIFT_MIN_WIND_MPH` (5 mph). `checkApplicationLabel` refuses `DRIFT_OFF_TARGET`; under standard policy it is priced (warning + compliance violation), under strict it blocks.
- `spray_field` (`registry/field-work.ts`) runs an earlier booking gate: `driftComplaintRisk(...)` → `sprayDriftDecision` (from `application-constraints.ts`, tolerance `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` in `community.ts`). A `HOLD` returns `PRECONDITION_FAILED` with `enablingTool: 'get_drift_risk'`.
- `src/farmbench/tools/work-order-label-checks.ts` derives `windTowardSensitive` from `nearestSensitiveNeighbour(state)` and `windDirectionDeg` from the seeded `sprayDecisionWeather`, within a ±45° cone.
- `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` (line 1151) includes `neighbour.kind === 'beekeeper'`, water, town and sensitive crop within the drift radius. `neighbour-apiary` exists in the starting state at 0.6 km, bearing west.
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (line ~345) computes seeded drift geometry at settlement and can file `SPRAY_DRIFT_COMPLAINT` notices and dock neighbour standing through `recordDriftComplaint`.
- **Hive-specific drift** is a separate model in `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (line 208): it places a synthetic hive downwind of the sprayed field at `BEE_DRIFT_STANDOFF_M` (`yard: 1200 m`, `near_bloom: 450 m`, `spray_adjacent: 90 m`), with a seeded ±30° jitter, then calls `driftDepositionFactor`. It is consumed in `createApiarySystem` whenever a spray order is active or completed on that tick.

## Runtime probe (seed `1`)

- On day 82 (wind 3.7 m/s, 188°, risk 0.026), `spray_field` on a flowering field with a beekeeper neighbour 0.6 km away proceeded and emitted the pollinator warnings (the booking was queued on PPE/phase capacity, not on drift).
- `beeDriftExposureFactor` produced non-zero exposure for a `spray_adjacent` colony during an active spray tick and drove the apiary drift branch (see 04).
- `sprayDriftDecision` returned `PROCEED` at risk 0.019–0.026; the tolerance gate is 0.25.
- `nearestSensitiveNeighbour` returned the beekeeper as a candidate for the label direction/distance check.

## What works

- The booking layer refuses/holds high drift-complaint risk before a spray is created, with an enabling-tool hint.
- The label checker refuses/warns `DRIFT_OFF_TARGET` when the wind carries toward a sensitive neighbour.
- The apiary tick models drift reaching hives, scaled by placement (`spray_adjacent` is ~13× closer than `yard`), and applies health damage.
- Neighbour drift complaints dock standing through the shared community complaint path.

## What is broken or missing for an AI agent

1. **[Medium] Two unrelated drift geometries.** The booking gate uses `nearestSensitiveNeighbour` + bearing; the hive-exposure model uses a synthetic standoff from `fieldLocationFromId(fieldId)` and never consults hive position, the beekeeper neighbour, or the apiary seam's field. A hive placed `yard` 1.2 km away can still be exposed if the synthetic geometry lands near its wind bearing, and a beekeeper neighbour 0.6 km away is not the same object as the farm's own colonies. Fix: derive a single drift geometry per field from persisted hive/seam positions and feed both the label gate and `beeDriftExposureFactor`.
2. **[Medium] `driftOffTarget` is only a priced cut under the standard policy.** A moderate wind toward a beekeeper is recorded, not blocked. That matches the documented "standard prices" contract but means an agent can cause a complaint from a single call without a stop.
3. **[Low] The drift complaint path does not consult the pollinator notice.** `applySprayDriftComplaints` files complaints and docks standing regardless of whether the beekeeper was warned. If the notice is meant to be real coordination, consider reducing complaint magnitude on notified fields (the apiary fallout already does).
4. **[Low] `driftExposureForPlacement` is exposed as `driftExposureFactor` in `get_apiary_quality` (0.92 for a `spray_adjacent` colony at 0.4 km) even when no spray is planned.** The name implies live exposure; it is geometry only.

## Evidence

- `source-verified`: `application-constraints.ts#driftOffTarget/#checkApplicationLabel`, `work-order-label-checks.ts` (direction cone and `nearestSensitiveNeighbour`), `field-work.ts` `spray_field` drift gate, `community.ts#nearestSensitiveNeighbour/#driftComplaintRisk/#recordDriftComplaint`, `crop-interventions.ts#applySprayDriftComplaints`, `bees.ts#beeDriftExposureFactor`.
- `runtime-probed` (seed 1): `spray_field` drift gate, `beeDriftExposureFactor` exposure on an active spray tick, `nearestSensitiveNeighbour` beekeeper resolution.

## Fix (exact)

- Extract one `sprayDriftGeometryForField(state, field, weather)` helper that uses persisted hive/seam positions and the nearest sensitive neighbour; call it from `applySprayLabelChecks`, `applySprayDriftComplaints`, and `bees.ts#beeDriftExposureFactor`.
- Add a `pollinatorNoticeActive` check inside `applySprayDriftComplaints` to reduce magnitude/probability when the beekeeper was notified (or document intentionally that notice does not cover neighbour complaints).
- Rename or qualify the `driftExposureFactor` readout (`placementDriftExposureFactor`) so it is not confused with live exposure.
