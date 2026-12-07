# Stage 7 — Standing

Trace drift deposition, neighbour complaints, `adjustNeighbourStanding`, Night
inspection lottery, fines and observations for clean vs dirty applications.

## Tools / symbols

- `src/farmbench/engine/weather.ts#driftDepositionFactor`
- `src/farmbench/engine/community.ts#driftComplaintRisk`, `#recordNeighbourComplaint`,
  `#adjustNeighbourStanding`, `#nearestSensitiveNeighbour`
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`
- `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`
- `src/farmbench/engine/compliance.ts#recordViolation`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | drift risk pre-checked in `spray_field` (`field-work.ts:374-398`) | source-verified |
| Reachable | runs on every completed spray with a sensitive neighbour downwind | source-verified |
| Executed | `applySprayDriftComplaints` called at settlement (`crop-operations.ts:1190-1198`) | source-verified |
| Effective | records complaints and adjusts standing; violations feed Night lottery | source-verified |
| Observable | notices/observations carry enabling tool `spray_field` | source-verified |
| Settled/durable | complaint/standing persisted; fines posted by Night | source-verified |
| Repeatable | containment/dedup by record id | source-verified |

## Trace

- **Drift geometry:** `field-work.ts` computes a `sprayDriftDecision` from
  `driftComplaintRisk` and refuses with `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED`
  above tolerance before any chemical is consumed.
- **Settlement deposition:** `crop-operations.ts:965-1003` computes `driftDepositionFactor`
  and feeds efficacy; `applySprayDriftComplaints` books neighbour consequences.
- **Violation routing:** `applySprayLabelChecks` records violations per reason
  (`work-order-label-checks.ts:194-204`) for the Night inspection lottery.
- **Mitigation:** ticket precision (`sprayTicketDriftMultiplier`) and wind-scaled setback
  change future drift/complaint outcomes.
- **Clean vs dirty:** a clean application records no violation; a dirty one does.
  Complaints are keyed by record id so they are not duplicated.

## Assessment

**Partially functional.** Drift is pre-checked, priced and routed to standing/Night, and
mitigation changes future outcomes. The dependency of standing on the unlinked storage /
per-machine contamination records (H-36-2, M-36-3) means a "clean" run's standing can be
driven by state that does not reflect the actual product used.
