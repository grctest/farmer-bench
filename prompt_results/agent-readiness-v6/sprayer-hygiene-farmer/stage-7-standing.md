# Stage 7 — Standing

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
Drift deposition, neighbour complaints, `adjustNeighbourStanding`, Night inspection lottery, fines and observations for clean vs dirty applications.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | complaint/standing notices surfaced via observation tools. | source-verified |
| Reachable | complaint risk derived from persisted drift factors. | source-verified |
| Executed | `applySprayDriftComplaints` and Night inspection lottery run. | source-verified |
| Effective | standing/fines change from persisted application truth. | source-verified |
| Observable/recoverable | notices deduped by id; mitigation changes future drift. | source-verified |
| Settled/durable | fines posted once; standing persists across tick. | source-verified |
| Repeatable/economical | guard paths fail safely; no duplicate complaint. | source-verified |

## Complete trace
- **Tool/action and schema:** read-side standing/notices; no direct agent mutation of standing.
- **Handler:** `crop-interventions.ts#applySprayDriftComplaints`.
- **Engine mutation:** `community.ts#recordNeighbourComplaint` / `#adjustNeighbourStanding`.
- **Scheduler/Night caller:** `finance/compliance-night.ts#inspectionLotteryNight`.
- **Persisted state/invariants:** community state invariants bound standing.
- **Observation/alert:** drift/outage alerts via `observe.ts#buildObservation`.
- **Ledger/NAV:** fines posted to ledger once.
- Exact symbols: src/farmbench/engine/weather.ts#driftDepositionFactor; src/farmbench/engine/community.ts#driftComplaintRisk / #recordNeighbourComplaint / #adjustNeighbourStanding; src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints; src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight.

## Positive path
Clean application; assert no complaint and standing unchanged.

## Negative / guard path
High-drift application; assert one complaint, one fine, and standing drop; repeat to assert no duplicate.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
