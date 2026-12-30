# Stage 7 — Standing

**Goal:** trace drift deposition, neighbour complaints, `adjustNeighbourStanding`, Night inspection lottery, fines and observations for clean vs dirty applications; verify no duplicate complaints/violations, non-destructive rejection, and that mitigation changes future outcomes.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / symbol | Handler / wiring | Mutation | Persisted / dedupe | Observation / settlement |
|---|---|---|---|---|---|
| Drift deposition | `src/farmbench/engine/weather.ts#driftDepositionFactor` | used by `applySprayDriftComplaints` (crop-interventions.ts) and the efficacy drift factor in `crop-operations.ts` | read-only geometry | — | — |
| Complaint | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` → `community.ts#recordDriftComplaint` → `recordDriftComplaintAtMagnitude` | called from spray completion | `recordNeighbourComplaint` docks standing via `complaintStandingDelta('drift', magnitude)`; mirrors into reputation | notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>`; complaint record key `COMPLAINT-SPRAY-<neighbour>-<year>-<day>-<seq>` — replayed order skips on existing notice id | `SPRAY_DRIFT_COMPLAINT` notice; `driftComplaintRisk` reads `driftBufferMitigationFactor` |
| Standing | `community.ts#adjustNeighbourStanding` | `community` tool `adjust_standing`; mirrored by `recordCommunityReputation` | clamps 0..100 and stamps `lastInteractionDay`; unknown neighbour = no-op | `neighbour.standing`, `complaints` | `communityReport`; `communityStandingMultiplier` / `communityTermsMultiplier` price later terms |
| Neighbour complaint tool | `community.ts#recordNeighbourComplaint` | `manage_community` / complaint action | same record id dedupe (`recordKey`) | `ComplaintRecord`, `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR` | — |
| Night inspection | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` | wired from `finance-system.ts:173` | each uninspected violation draws a seeded inspection (base probability × (1 + 0.15·repeat)); caught → fine `INSPECTION_FINE_CENTS[kind] × (1 + 0.25·repeat)`, `inspected=true` | violation `inspected/fineCents`; `NOTICE-INSPECTION-<id>` | ledger `fines`; `payOrAccrue` so cash cannot truncate liability |
| Violation write | `compliance.ts#recordViolation` | called by `applySprayLabelChecks` for every advisory cut | appends violation to `extendedSystems.compliance.violations` | `recordViolation` dedupes? — each call appends; the inspection lottery marks caught ones | — |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| Deposit geometry is seeded and deterministic | yes (`sprayPassGeometry` + `uniform` weather stream) | `source-verified` |
| Only downwind, exposed neighbours charged | yes (`neighbourIsDriftExposed` + `sprayDriftExposureFromGeometry` floor) | `source-verified` |
| Complaints dedupe | yes — notice-id check + complaint record id + `recordNeighbourComplaint` id guard | `source-verified` |
| Violations dedupe | **no dedupe on write** — repeated failed/valid bookings re-append the same kind; `inspectionLotteryNight` inspects each row independently (repeated calls here are the SH-06 leak) | `source-verified` |
| Rejection is non-destructive | **not always** — a booked `spray_field` rejected downstream (work window, capacity) returns the post-label-check state, committing its violations (SH-06) | `source-verified` |
| Mitigation changes future risk | yes — `driftBufferMitigationFactor`, `sprayGuardCoverFactor` halve drift odds, higher standing improves buyer terms | `source-verified` |
| Standing is persisted and clamped | yes, 0..100 | `source-verified` |
| Fine settlement | yes — `fines` ledger debit via `payOrAccrue`; repeat escalation | `source-verified` |
| Night wiring | yes — `finance-system.ts` calls `inspectionLotteryNight` | `source-verified` |

## Stage verdict

**Fully functional (source)** for the complaint → standing → fine chain and its duplicate guards. The only defect in this stage is the rejection-payload leak from SH-06 (a rejected spray can leave violations behind for the inspection lottery).

## Relevant source symbols

`src/farmbench/engine/weather.ts#driftDepositionFactor` · `src/farmbench/engine/community.ts#driftComplaintRisk` · `#recordNeighbourComplaint` · `#adjustNeighbourStanding` · `#recordDriftComplaint` · `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` · `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` · `src/farmbench/engine/compliance.ts#recordViolation` · `INSPECTION_FINE_CENTS`
