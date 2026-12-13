# Stage 10 - Drift, neighbours and pollinators

Stage verdict: **Fully functional** technically.

Drift risk is a typed decision from wind geometry, a complaint is rolled from exposure and standing, and it lowers neighbour standing. Pollinator coordination is gated by label and apiary contract state, and neighbour notification is a recorded action.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Drift decision | [[src/farmbench/engine/application-constraints.ts#sprayDriftDecision]] (43-69), `DRIFT_MIN_WIND_MPH` 5, `windTowardSensitiveFromBearing` (71-85), `applicationConditionsFromGeometry` (87-100).
| Risk | [[src/farmbench/engine/community.ts#driftComplaintRisk]] (789-827): wind factor, proximity, bearing alignment, neighbour sensitivity.
| Complaint | `recordDriftComplaint` after a completed spray with a seeded roll (crop-interventions.ts:360-430); [[src/farmbench/engine/community.ts#recordNeighbourComplaint]] and [[src/farmbench/engine/community.ts#adjustNeighbourStanding]] (622-680, 918-980).
| Economic consequence | Standing multiplier prices spray bills and other dealings (`communityStandingMultiplier`, work-order-planning.ts:547-560); apologies/repair paths exist in community tools.
| Pollinators | `pollinatorAllowed` label gate (448-461); bloom-spray hive risk warning names contracts and enabling tools (work-order-label-checks.ts:225-260); apiary contract bloom-spray breach from persisted orders (apiary-gates.ts `contractBloomSpray`).
| Neighbour notification | `notifyPollinators` and community notice actions persist records (sprayer-hygiene.ts:775-807; community.ts:1190-1210).

## Findings

None.
