# Stage 8 — Setbacks and environmental gates

## Result

**Functional but weakly armed.** The gate is consumed at settlement and drives efficacy; however
the default parcel distance triple can only breach on a `flood_risk` parcel and only above 20 mm
(RS-10).

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Setback thresholds | `engine/water-rights.ts#fieldWaterSetbackCheck` | pass | well `< 30 m` & `mm > 15`; water `< 10 m` & `mm > 20`; house `< 15 m` & `mm > 25`; `efficacyFactor = breach ? 0.7 : 1` |
| Feature-derived distances | `#fieldSetbackDistancesFromFeatures` | pass | `flood_risk → water 8 m`; `home_yard → well 45 m, house 25 m`; else 60 m for all three |
| Bounded distances | `#withFieldSetbacks` / `#boundedFieldSetback` | pass | clamp `0..1_000` |
| Opening seed | `engine/scenario.ts#parcelSetbackDistances` | pass | the canonical opening writes distances from the parcel features (`scenario.ts:694`) |
| Setback tool | `tools/registry/water.ts#waterToolEntries` `set_field_setbacks` | pass | recomputes from the parcel catalog; caller-supplied distances are echoed in `ignoredArgs`, never applied |
| Consumed at order | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | pass | computes `setback`, adds `setbackBreach` and warnings, escalates to `community_complaint` after 3 prior complete breaches |
| Consumed at settlement | `water-rights.ts#applyIrrigateCompletion` → `deliveryFactor` | pass | setback `efficacyFactor` multiplies `effectiveMm`, so a breaching pass delivers 30 % less water |
| Three-breach escalation | `assertIrrigationOrderGates` | pass | records `community_complaint` through `recordViolation` |
| Fix-field readiness | `engine/community.ts#waterSetbackGate` | pass | publishes the binding neighbour and distance (`WATER_SETBACK_NEIGHBOUR_ID`, `WATER_SETBACK_MIN_DISTANCE_M = 30`) |
| Advisory reader | `water-rights.ts#fieldWaterBudgetView` | pass | live `get_field_status` caller (`tools/registry/observability.ts:668`), read-only |
| Agenda `waterBudgetFor` | `tools/registry/w3-read-tools.ts:71` | pass | read-only farm-level aggregate; no settlement write |

## Verdict on the "advisory reader with no live caller" check

`fieldWaterBudgetView` has a live read caller (`get_field_status`), so it is **not** a dead helper.
It is correctly labelled advisory: it writes nothing and is not a gate. Its `winterisation` and
`waterPriorityAdvisory` blocks are additive reads.

## Gap (RS-10)

For the two parcels that can support irrigation (`home_place_40` → 60/45/25, `irrigated_120` → 60/60/60)
no distance is inside any breach band, so `fieldWaterSetbackCheck` returns `breach: false` and the
0.7 efficacy multiplier never fires via the sanctioned path. Only `river_bottom_80` (flood_risk →
water 8 m) can breach, and only on a pass over 20 mm. The order-time warning
`setback_unknown:state_distances_required` is emitted only when all three distances are undefined,
which the canonical opening does not do.

## Findings referenced

- RS-10 (Low).
