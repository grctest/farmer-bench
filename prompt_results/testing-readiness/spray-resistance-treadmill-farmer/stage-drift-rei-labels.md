# Stage: drift, REI and labels

Design intent from `lat.md/compliance-trade.md` (Application label checks,
Documents and label constraints), `lat.md/community-welfare.md` (Community
standing) and `lat.md/crop-operations.md` (Interventions).

## Label gate

`src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (521+)
is the single label authority; `#stageAllowed` (381+) and `#bufferMet` (335+)
are its crop-stage and setback legs, and `#reiUntilTickFromHours` (1390-1404)
converts hours to ticks with four 6-hour ticks per day.

`src/farmbench/tools/work-order-label-checks.ts` splits the outcomes:

- `#BLOCKING_LABEL_REASONS` (276-289) is the legal-mirror set that refuses:
  `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`.
- `#STRICT_BLOCKING_LABEL_REASONS` (291-303) adds stage cut-offs, pollinator
  hazards, rate/annual caps, restricted-use certification, wind, drift,
  rainfast and inversion - only under a strict policy.
- Everything else books with a violation plus a priced per-zone warning
  (`isBlockingLabelReason`, 305-312; `applySprayLabelChecks`, 91+;
  `checkZoneSprayBlocks`, 363+; `checkStandardSprayBlocks`, 514+).

At activation, REI is a hard gate:
`src/farmbench/tools/registry-work-order-activation.ts:749` calls
`reiEntryBlocked(targetField.rei.untilTick, state.clock.ticks)`
(`application-constraints.ts:1377-1386`). Spray activation also requires
stocked applicator PPE (`registry-work-order-activation.ts:513` via
`#sprayPPEStocked`, `labour-compliance.ts:213-220`).

## Drift complaints

`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`
(342-436) runs at spray completion:

1. resolves wind geometry and the wind-widened label setback
   (`#sprayPassGeometry`, 264-285);
2. halves complaint odds for a same-day spray guard (`sprayGuardCoverFactor`,
   365-371; `task-assignments.ts`);
3. for each downwind, exposed neighbour
   (`community.ts#neighbourIsDriftExposed`, 718-737 - beekeepers, water
   bodies, sensitive crops and towns within their radius, farms within 1.5 km
   when growing the sprayed crop), computes the seeded exposure factor and
   draws a uniform roll (`crop-interventions.ts:386-407`);
4. files `recordDriftComplaint` with a clamped magnitude
   (`#sprayComplaintMagnitude` = 0.5 + exposure, 324-327) and a stable notice
   id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` (410-435).

`src/farmbench/engine/community.ts#recordDriftComplaint` (873+) and
`#recordDriftComplaintAtMagnitude` (907+) clamp the magnitude into 0.5-1.5
(`COMPLAINT_MAGNITUDE_MIN/MAX`, 174-184) and compute the standing debit with
`#complaintStandingDelta` (192-199): `-max(1, round(12 * eventMagnitude(kind) *
scale))`. `#recordNeighbourComplaint` (650-678) applies that debit through
`#adjustNeighbourStanding` (570-597), mirrors it into the neighbour's
counterparty reputation (`mirrorNeighbourReputation`), and increments the
complaint count. Complaint kinds are the six in
`#COMMUNITY_COMPLAINT_KINDS` (122-129), including `crop_damage`.

Standing is clamped 0..100 and priced by `#communityStandingMultiplier`
(0.95 + standing/1000, 142-144) and `#communityTermsMultiplier` (150-153), so
drift complaints raise local input/contract terms as well as the reputation
score. Drift exposure persists on the neighbour's standing, while the spray
pass's own label gate is the compliance record.

## REI entry consequence

`#reiEntryOutcome` (`crop-interventions.ts:455-487`) models the worker entry
decision: no consequence outside an REI; a supervisor override requires a
logged id and yields a recorded illness/WPS event; a blocked entry made anyway
yields the same illness plus a violation flag. It is a pure policy helper
(no non-test caller), while the actual block is the activation gate above.
The override modes are the closed set in
`state/foundation-seams.ts#REI_OVERRIDE_MODES` (`blocked|supervisor_override`).

## Contractor spray path

Immediate contractor spraying (`hire-contractor.ts:984-1046`) calls
`applySprayWorkOrder` directly, bypassing `checkStandardSprayBlocks`,
`applySprayLabelChecks`, REI activation, and PPE stock checks - the same bypass
reported as F-09-02 in the contractor audit, repeated here as S-11-03 because it
lets a treadmill agent spray an incompatible or unsafe product without the
gates.
