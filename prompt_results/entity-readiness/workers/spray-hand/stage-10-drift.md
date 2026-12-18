# Spray-hand stage 10 — Drift, neighbours and pollinators

**Result: Pass.** Evidence: source-verified.

## Evidence matrix

| Requirement | Source | Class |
|---|---|---|
| `driftComplaintRisk` turns wind/direction/distance into risk | `community.ts#driftComplaintRisk` :981–1029 (wind factor capped 1.5, proximity 1/(1+d²), sensitivity by neighbour kind) | source-verified |
| `recordNeighbourComplaint` + `adjustNeighbourStanding` give real consequence | `community.ts#recordNeighbourComplaint` :788–830, `#adjustNeighbourStanding` :550, `#recordDriftComplaintAtMagnitude` :1104–1145 (standing delta + terms multiplier) | source-verified |
| Complaint chain live from a completed spray | `crop-interventions.ts#applySprayDriftComplaints` :344–438 → called by `crop-operations.ts:1251` and `spray-ticket-terms.ts:322` | source-verified |
| Hold/proceed decision typed and shared | `community.ts#sprayDriftDecision` :1037–1052 delegates to `application-constraints.ts#sprayDriftDecision` :40–66 at tolerance 0.25; live in `field-work.ts:392–416`, `observe-views.ts:3721`, `registry/community.ts:1953` | source-verified |
| Neighbour notification required before spraying near sensitive ground | `spray_field` pre-flight risk hold + `applySprayLabelChecks` pollinator adjacency warning with `enabling_tools=manage_bees,spray_field`; pollinator notice active check in `crop-operations.ts:1072–1080` | source-verified (advisory notice + priced bloom hazard in standard; hard block in strict) |
| Beekeeper/pollinator coordination gates a flowering crop | `bees.ts#bloomSprayHiveRisk`, `#effectiveHives`, `#rentedHivesForField`; `work-order-label-checks.ts:191–219`; `STRICT_BLOCKING_LABEL_REASONS` includes `POLLINATOR` | source-verified |
| Concrete economic/reputational consequence | standing delta → `communityStandingMultiplier` → buyer terms; `recordViolation` fines at Night; bloom-without-notice 0.9 efficacy factor | source-verified |

## Trace

Weather geometry (`sprayPassGeometry`, `windTowardSensitiveFromBearing`, `applicationConditionsFromGeometry`) → seeded exposure roll → `recordDriftComplaint` → `recordNeighbourComplaint` → standing + terms; notices `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` dedupe replay. No open finding.
