# Stage 7 — Standing

Drift deposition, neighbour complaints, standing, Night inspection, fines and the
observation/feedback loop for clean versus dirty applications.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Drift deposition | spray booking and completion | field work | `driftDepositionFactor` | pure geometry: zero inside the label buffer or crosswind; `cos²` direction taper, distance decay, wind push | booking pre-check; completion complaints | none | none | none | `src/farmbench/engine/weather.ts#driftDepositionFactor`, `#driftSetbackDistanceM` | source-verified |
| Drift pre-decision | `spray_field` invoke | field work | `sprayDriftDecision(driftComplaintRisk(...))` | tolerance `SPRAY_DRIFT_RISK_TOLERANCE` 0.25; `HOLD` refuses with `PRECONDITION_FAILED`/`DRIFT_RISK_EXCEEDED` and `enablingTool: get_drift_risk` | booking | none | code + risk + tolerance | none | `src/farmbench/engine/community.ts#driftComplaintRisk`, `#sprayDriftDecision`, `#SPRAY_DRIFT_RISK_TOLERANCE`; `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | source-verified |
| Complaint settlement | completion | n/a | `applySprayDriftComplaints` | per exposed neighbour: seeded roll on `weather`, probability `min(1, exposure × 1.5 × sprayGuardCover × ticketMultiplier × (1 + risk))`; notice `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` guards duplicates | completion | complaint record on the neighbour, bounded 64 | `SPRAY_DRIFT_COMPLAINT` notice | standing dock via terms multiplier | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `#sprayPassGeometry`, `#sprayDriftExposureFromGeometry`, `#sprayComplaintMagnitude` | source-verified |
| Standing write | complaint path and `respond_to_complaint` | community tool | `recordNeighbourComplaint` → `adjustNeighbourStanding` | clamps standing 0..100; applies a magnitude-scaled negative delta; increments complaint count; mirrors the applied delta into reputation; caps complaint records at 64 | complaint path | `NeighbourState.standing`, `complaints`, `complaintRecords`; invariants bound standing/reputation | community report | terms/prices | `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `#adjustNeighbourStanding`, `#recordDriftComplaint`, `#recordDriftComplaintAtMagnitude`, `#complaintStandingDelta`, `#complaintRecordId` | source-verified |
| Night inspection | Night finance | composer pass | `inspectionLotteryNight` | each uninspected violation draws `inspectionProbability` (default 0.1) escalated 15% per prior inspected offence of the same kind; on detection posts `INSPECTION_FINE_CENTS[kind] × (1 + 0.25 × repeat)` via `payOrAccrue` to `fines`, marks it inspected and emits `NOTICE-INSPECTION-<id>`; reputation hit | `createFinanceSystem` Night chain | `compliance.violations[].inspected/fineCents` | `INSPECTION_FINE` notice | debit `fines`, credit `cash` (or payable) | `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`; `src/farmbench/engine/compliance.ts#INSPECTION_FINE_CENTS` | source-verified |
| Violation writer | label cuts, PHI, stop breaches | n/a | `recordViolation` | appends `{id: 'VIOL-<year>-<day>-<length+1>', kind, fieldId?, day, yearIndex, inspected:false}` | tool and completion paths | `extendedSystems.compliance.violations` (unbounded) | via compliance status | none until inspected | `src/farmbench/engine/compliance.ts#recordViolation` | source-verified |
| Clean/dirty observations | `get_observation`, `get_community_status`, `get_field_status` | observe domain | `buildObservation`, `communityReport`, `weedRiskView` | clean: no complaint, standing 50, no violation; dirty: complaint + standing dock + terms multiplier, violation list | n/a | read-only | resistance, standing, complaints | none | `src/farmbench/engine/observe-views.ts`; `src/farmbench/engine/community.ts#communityReport`; `src/farmbench/tools/registry/observability.ts#weedRiskView` | source-verified |

## Behaviour verified against the brief

- **Complaints and violations are not duplicated:** the drift notice id is keyed by order and
  neighbour, and `recordNeighbourComplaint` refuses a duplicate record id. The inspection
  marks a violation inspected, so it fines once.
- **Mitigation changes future drift/standing:** a wind-widened buffer raises the zero-deposit
  radius, a completed `spray_guard` chore halves the complaint probability, and ticket
  precision multiplies it. Standing feeds the priced spray standing multiplier only when the
  opt-in `sprayStandingPricingEnabled` run flag is set
  (`src/farmbench/engine/run-config.ts#sprayStandingPricingEnabledFor`); otherwise the
  `standingMultiplier` shown by `spray_field` is informational and settlement charges the
  inventory value unchanged.
- **Rejection is non-destructive:** FAILS for spray bookings (SHF-13). A refused booking can
  still commit the violations the label checker recorded, which later feed this lottery.
- **Clean versus dirty:** a clean application (no drift exposure, no label cuts) records
  nothing; a dirty one records a notice, docks standing and can be fined at Night. There is
  no positive standing reward for staying clean.
- **Boom-spill standing path:** the record/contain helpers exist but have no caller, so an
  uncontained boom spill can never be recorded or cleaned through any tool (SHF-16).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Drift tools and codes are registered and provider-visible. |
| Reachable | Pass | Opening neighbours (apiary 0.6 km, creek 0.4 km, orchard, farm) make drift geometry and complaints reachable. |
| Executed | Pass | Complaint, standing and inspection paths mutate persisted state through real Night/tool callers. |
| Effective | Partial | Fines and standing move, but sprayer contamination itself never reaches an outlet or a fine; only label cuts do. |
| Observable and recoverable | Partial | Notices and standing are visible; a rejected booking's violations are invisible in the rejection result. |
| Settled and durable | Pass | Standing clamps and persists across phases; fines settle once. |
| Repeatable and economical | Not verified | Standing economics are small (±5% terms) and no persona run was authorized. |

## Findings touching this stage

- **SHF-13 (Medium)** rejected spray bookings commit violations that later feed this lottery.
- **SHF-16 (Medium)** boom-spill record/contain seam is dead.
- **SHF-04 (High)** contamination from an override is invisible, so dirty applications cannot be distinguished from clean ones except by a later status read.
- **SHF-17 (Medium)** detected illegal rinsate does not record a violation.
