# Stage 5 — Observable and recoverable

Persona: seed `farmbench-audit-neighbour-hansen-01`, standard ruleset, default home-place farm, 365-day horizon. All rows **source-verified**.

## Evidence matrix

| Observation / recovery check | Tool or notice | Exact source symbol | Evidence | Result |
|---|---|---|---|---|
| Neighbour standing and complaint count visible | `get_community` → `communityReport(state)` rows carry `standing`, `complaints`, `band`, geometry | `src/farmbench/engine/community.ts#communityReport` (~454-547); `src/farmbench/tools/registry/community.ts#communityToolEntries` (~492) | source-verified | Pass |
| Standing, band, terms multiplier, complaint history per neighbour | `get_reputation counterpartyId=neighbour:neighbour-hansen` → `score/standing`, `band`, `termsMultiplier`, `complaints`, `kind`, `counterpartyKind` | `src/farmbench/tools/registry/community.ts` (~437-463) | source-verified | Pass (`counterpartyKind='ineligible'` for a farm — `NF2026-04`) |
| Drift risk / hold decision / buffer / water setback visible before spraying | `get_drift_risk` (phase `'*'`) → `driftComplaintRisk`, `sprayDriftDecision`, `bufferCompliance`, `waterSetback`, `cropNeighbours`, `neighbours` | `src/farmbench/tools/registry/community.ts` (~1904-1969) | source-verified | Pass (water setback advisory — `NF2026-07`) |
| Complaints observable in the briefing | `communityAlerts`, `communityObservationBlock` (average standing, band, complaint chain, neighbour count, donation count, intake remaining) | `src/farmbench/engine/community.ts#communityAlerts`, `#communityObservationBlock`, `#complaintChain`; `src/farmbench/engine/observe-views.ts` (~2149-2150, ~5088) | source-verified | Pass |
| Complaint notices carry neighbour id and enabling recovery | `SPRAY_DRIFT_COMPLAINT`, `CROP_DAMAGE_COMPLAINT`, `SECURITY_ALARM_COMPLAINT` notices include `neighbourId`; `respond_to_complaint` resolves by notice id | `src/farmbench/engine/crop-interventions.ts` (~426-434); `src/farmbench/engine/community.ts#applyWildlifeNightComplaints`, `#applySecurityNightComplaints`; `src/farmbench/tools/registry/community.ts#respond_to_complaint` | source-verified | Pass |
| Next enabling action visible | `respond_to_complaint`, `get_drift_risk`→`spray_field`, `get_elevator_slots`, `end_day` for intake reset | `src/farmbench/tools/registry/community.ts` (~1463 `enablingTool: end_day`, ~1910), `src/farmbench/tools/registry/field-work.ts` (~413) | source-verified | Pass |
| Specific, non-destructive rejection codes | `UNKNOWN_NEIGHBOUR`, `INVALID_COUNTERPARTY`, `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `ELEVATOR_REJECTED`, `INVALID_SALE`, `MACHINE_ON_LOAN`, `UNKNOWN_MACHINE`, `UNKNOWN_LOAN`, `NEIGHBOUR_MISMATCH`, `NO_AUTHORITY`, `DUPLICATE_DONATION`, `INTAKE_CAPACITY_EXCEEDED`, `UNKNOWN_NOTICE`, `SLOT_FULL`, `OUT_OF_HOURS` | `src/farmbench/tools/registry/community.ts`, `src/farmbench/tools/registry/logistics.ts`; codes registered in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` / `#DOMAIN_REJECTION_CODES` | source-verified | Pass |
| Recovery paths work | respond (mitigation + restore), repay/return, rebook (`SLOT_FULL.nextAvailableDay`), borrow operating line, trade again | `src/farmbench/tools/registry/community.ts#respond_to_complaint`, `#return_equipment`; `src/farmbench/tools/registry/logistics.ts` (~1350-1364) | source-verified | Pass |
| Registration/tool-reference integrity | enabling hints validated against live registry; notice hints normalized | `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Pass |

## Complete trace (observable and recoverable)

- Reads reach the agent in every phase; mutations in M/A/E. `communityReport` and `communityObservationBlock` are fed by the same persisted `state.neighbours` and `state.extendedSystems.foodBank` that the handlers mutate, so observations cannot drift from state.
- A drift complaint is observable twice: as a `SPRAY_DRIFT_COMPLAINT` notice with `neighbourId`, and as lower standing in `get_community`/`get_reputation`. `respond_to_complaint` consumes either a `ComplaintRecord` or the notice, refuses a caller-supplied wrong neighbour (`NEIGHBOUR_MISMATCH`), charges mitigation, restores ≤12 standing and posts a `COMPLAINT_RESPONDED` notice.
- `get_reputation` exposes the *terms* multiplier actually used by trade (`communityTermsMultiplier(neighbour.standing)`), not the farm-wide NAV hint, so an agent can trust the quoted economics.
- Slot contention is observable through `get_elevator_slots` (`capacityUnits`, `bookedUnits`, `availableUnits`) and `observe-views.ts` (~1941-1962) reports free capacity per day; `SLOT_FULL` discloses `nextAvailableDay`.

**Result: Pass**, with classification/donation caveats (`NF2026-04`, `NF2026-06`) carried from Stage 4 and the advisory water setback (`NF2026-07`).
