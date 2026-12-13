# Stage 02 - Spatial interaction and reputation consequences (stages 4-5)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Spatial and setback interaction

**Verdict: partially functional.**

- Drift: `neighbourIsDriftExposed` (`engine/community.ts:718-745`) returns true
  for a water body within `DRIFT_KIND_MAX_DISTANCE_KM.water_body` = 1.5 km
  (`:686-700`); the creek is 0.4 km. Risk uses distance, bearing, wind
  alignment and sensitivity 1 (`:789-830`), and completed sprays can file a
  complaint (`engine/crop-interventions.ts:330-430`).
- Water setback: `waterSetbackGate` (`engine/community.ts:742-785`) selects
  `WATER_SETBACK_NEIGHBOUR_ID` = `neighbour-creek`, uses
  `field.distanceToWaterM ?? neighbour.distanceKm * 1000`, compares against
  `WATER_SETBACK_MIN_DISTANCE_M` = 30, and returns a violation code with
  `enablingTool: spray_field`.
- Manure: `apply_manure` runs `manureSetbackCheck` against the persisted field
  water distance (`registry/manure.ts:564-600`); a breach stays committable but
  cuts efficacy and records a violation, and unknown distances also record one.
- Defects:
  - The 30 m gate has exactly one consumer, `get_drift_risk` - an advisory
    read. No spray or application path enforces `WATER_SETBACK_MIN_DISTANCE_M`;
    the enabling tool it names does not check it (NC-M2).
  - `field.distanceToWaterM` is caller-declared through `set_field_setbacks`
    (`registry/water.ts:596-680`, bounded 0..1000) and takes precedence over
    the creek's catalog 0.4 km in both the advisory and the manure check. A
    caller can declare 1,000 m and avoid the manure breach/violation while the
    creek is 400 m away (NC-M1).
  - The catalog default for `flood_risk` parcels is 8 m
    (`engine/water-rights.ts:1440-1452`), below the published 30 m minimum, so
    those fields permanently show a water-setback violation (NC-L1).

## Stage 5 - Reputation consequences

**Verdict: fully functional.**

- `recordCommunityReputation` writes `neighbour:neighbour-creek`
  (`engine/reputation.ts:459-473`); `recordNeighbourComplaint` mirrors only the
  applied delta (`engine/community.ts:650-678`).
- A later `get_reputation('neighbour:neighbour-creek')` reads the updated
  standing and band (`registry/community.ts:425-450`), and `communityReport`
  reads the persisted neighbour row.
- `recordWelfareReputation`, `recordViolationReputation` and
  `landlordReputationKey` do not apply: the creek is not a processor, not the
  regulator key, and not a lessor.

## Evidence matrix

| Stage | Tool | Handler | Engine mutation | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|
| 4 | `spray_field`, `get_drift_risk`, `apply_manure`, `set_field_setbacks` | `registry/field-work.ts:370`; `registry/community.ts:1864`; `registry/manure.ts:844`; `registry/water.ts:596` | drift complaint, setback check, field distance | `neighbours[].standing/complaints`, `fields[].distanceToWaterM` | standing clamp, setback bounds | source-verified |
| 5 | `get_reputation` | `registry/community.ts:417` | `recordCommunityReputation` | reputation graph + neighbour row | score clamp 0..100 | source-verified |
