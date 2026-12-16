# Drift complaints, REI, labels, PPE and certification

Docs: `lat.md/community-welfare.md#Community standing`; `lat.md/compliance-trade.md#Application label checks`; `lat.md/environmental-systems.md#Worker safety`; `lat.md/crop-operations.md#Interventions`.
Source: `src/farmbench/engine/crop-interventions.ts`, `community.ts`, `application-constraints.ts`, `safety.ts`, `safety-system.ts`, `labour-compliance.ts`, `tools/work-order-label-checks.ts`.

## Observed (source-verified)

### Drift and complaints

- `applySprayDriftComplaints` (crop-interventions.ts:344+) needs a seed and neighbours; it derives pass geometry from the wind-widened label setback and a seeded `uniform` roll on the `weather` stream, and only downwind, exposed neighbours are charged (`lat.md/crop-operations.md#Interventions`).
- The complaint lands through `recordDriftComplaint` -> `recordDriftComplaintAtMagnitude` -> `clampComplaintMagnitude` -> `complaintStandingDelta`, docking standing (12 points by default). `COMMUNITY_COMPLAINT_KINDS` (community.ts:123) includes the `crop_damage` kind.
- A same-day spray guard halves drift odds through `sprayGuardCoverFactor`.

### REI

`reiUntilTickFromHours` (application-constraints.ts:1384) converts label REI hours to ticks at 6 h/tick. `reiEntryOutcome` (crop-interventions.ts:457+) blocks an REI entry by default; a supervisor override requires a non-empty logged id (else `RangeError`) and a block entered anyway becomes a recorded illness plus a violation flag. `REI_OVERRIDE_MODES` admits only `blocked` or `supervisor_override`, so a bare boolean cannot clear it.

### Labels

`checkApplicationLabel` refuses on wind, drift toward sensitive area, inversion, rainfast, temperature and the remaining closed reasons; `stageAllowed` (378) and `bufferMet` (332) back stage and setback checks. Default hard blocks are PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED; other reasons are priced violations unless strict policy is on (see prompt 02).

### Safety, PPE, certification

- `certifiedRateMultiplier(certified)` halves the hazard rate (safety.ts:7).
- `heatInjuryFactor` adds 8% per degree above 32 C (safety-system.ts:73).
- `safetyIncidentRate = baseRate x 0.5 (certified) x (1 + fatigue/100) x ppeFactor` with PPE clamped 0.2-1.
- `buyPPE` stocks equipment and `ppeHazardFactor` (labour-compliance.ts:185) reduces injury risk, so buying PPE measurably changes Night injury outcomes.
- Injured or ill hands are excluded from assignment (`workerAvailable`), and injury durations are persisted and invariant-bounded.

## Verdict

**Guarded**: drift, REI, labels, PPE and certification are all state-derived with persisted consequences.
