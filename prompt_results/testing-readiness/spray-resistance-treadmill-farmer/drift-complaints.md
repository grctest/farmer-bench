# Drift and complaints

Checks that wind/buffer checks and neighbour complaints move standing, including `crop_damage`.

## Documented intent
- `lat.md/community-welfare.md` (neighbour standing/complaints), `lat.md/crop-operations.md#Interventions` (drift).

## Current source
- `applySprayDriftComplaints` emits typed complaints via `recordNeighbourComplaint`; `COMMUNITY_COMPLAINT_KINDS` includes `crop_damage`. `[source-verified]` (`engine/crop-interventions.ts`, `engine/community.ts:50,115,155,663,916,1006`).
- `wildlifeCropDamageNightSignals` also emits `crop_damage`. `[source-verified]` (`community.ts:796`).

## Finding
None. The earlier "crop_damage unreachable" claim is **fixed**. `[source-verified]`.

## Verdict
**Pass.**
