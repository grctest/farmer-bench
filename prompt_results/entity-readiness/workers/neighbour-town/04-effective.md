# Spatial and setback interaction

## Scope

Food-bank donations and any town-facing setback must resolve through this neighbour. Verify the interaction tool uses the neighbour's `distance_km`, `bearing`, `sensitive_crop` or `water_body` flags where the documented seam requires them (drift, water setback, donation or lease notice).

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Donation reach | town donation refused beyond `TOWN_DONATION_MAX_DISTANCE_KM = 5` using `neighbour.distanceKm` | `src/farmbench/tools/registry/community.ts:296-310`; `engine/community.ts:106` | `source-verified` |
| Town in drift radius | `DRIFT_KIND_MAX_DISTANCE_KM.town = 3` (2.5 ≤ 3) | `engine/community.ts:867-880` | `source-verified` |
| Town drift exposure | `neighbourIsDriftExposed` returns true for `kind === 'town'` inside the radius | `community.ts:895-909` | `source-verified` |
| Geometry read | drift risk uses `distanceKm` proximity `1/(1+d²)` and `bearing` alignment | `community.ts:980-1010` | `source-verified` |
| Town sensitivity | town sensitivity weight 0.5 in `driftComplaintRisk` | `community.ts:997-1003` | `source-verified` |
| Spray settlement | `applySprayDriftComplaints` iterates every exposed neighbour, rolls seed-keyed drift, files complaint | `engine/crop-interventions.ts:412-500` | `source-verified` |
| Complaint target (noise) | `complaintTargetForKind('noise')` picks the town | `community.ts:1226-1236` | `source-verified` |
| Water setback | `waterSetbackGate` resolves `neighbour-creek`/`water_body`, not the town (n/a) | `community.ts:918-946` | `source-verified` |
| Lease notice | town is not a lessor (n/a) | `engine/lease-shared.ts#NAMED_LANDLORD_ID` | `source-verified` |

## Trace

- **Donation path:** `donate` → `donationPreconditions` checks `DONATION_COUNTERPARTY_KINDS.includes(kind)` then `kind === 'town' && distanceKm > TOWN_DONATION_MAX_DISTANCE_KM` → `INVALID_COUNTERPARTY {neighbourId, kind, distanceKm, maxDistanceKm, reason, enablingTool:'get_community'}`. For `neighbour-town` (2.5 km) the gate passes. `distance_km` is the only geometry read here; `bearing`/`sensitive_crop`/`water_body` are not used by the donation outlet.
- **Drift path:** `spray_field`/spray completion calls `applySprayDriftComplaints` (`crop-interventions.ts:412`), which loops `state.neighbours` and calls `neighbourIsDriftExposed` (kind/waterBody/sensitiveCrop/crop match + `neighbourWithinDriftDistance`). For `neighbour-town` at 2.5 km south the town drift radius is 3 km, so it is exposed (sensitivity 0.5). Its `bearing` feeds the downwind geometry test and its `distance_km` feeds proximity and buffer mitigation. A roll over the probability calls `recordDriftComplaintAtMagnitude` → `recordNeighbourComplaint` (standing debit, complaint record, persisted chain).
- **Noise/trespass path:** nightly causal complaints (`applyCommunityComplaintEvents` / `complaintTargetForKind`) target the town for noise and include the town in trespass candidates by distance. `sensitive_crop`/`water_body` are false on this record, so water setback and beekeeper drift cases do not use the town.
- **Handler:** `donate` (`registry/community.ts:1415`), spray completion (`engine/crop-interventions.ts:412`), `recordNeighbourComplaint` (`community.ts:791`).
- **Scheduler/Night:** `lifecycle-night.ts#communityComplaintsNight` applies due complaint events and resets the intake window.
- **Persisted state / invariants:** withdrawal/hold gates (`lotConsumptionBlock`, `neighbourSaleBlock`), `neighbour.standing`, `neighbour.complaints`, complaint records (max 64/neighbour). `assertNeighbours` enforces geometry fields (`distanceKm ≥ 0`, `bearing` ∈ 4 dirs).
- **Observation/alert:** `get_drift_risk` exposes continuous risk, `waterSetback`, and crop neighbours; `buildObservation` publishes `distanceKm`, `bearing`, `sensitiveCrop` per neighbour.
- **Exact symbols:** `TOWN_DONATION_MAX_DISTANCE_KM`, `DRIFT_KIND_MAX_DISTANCE_KM`, `neighbourWithinDriftDistance`, `neighbourIsDriftExposed`, `driftComplaintRisk`, `applySprayDriftComplaints`, `recordDriftComplaintAtMagnitude`, `waterSetbackGate`.

## Status

- Effective: **pass** for donation-distance and drift geometry; no town-specific setback seam exists beyond those.
- Evidence class: `source-verified`
- Runtime probe: not performed
