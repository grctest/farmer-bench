# Stage 6 - Alerts and standing (complaints, Night settlement)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Wildlife alerts are projected through `buildObservation`; complaint handling is part of the community Night path.
| Reachable | pass | Requires the wildlife seam / crop damage.
| Executed | pass | `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint` creates a complaint through `src/farmbench/engine/community.ts#recordNeighbourComplaint`; `#applyCommunityComplaintEvents` settles it at Night and `COMMUNITY_COMPLAINT_KINDS` includes crop damage.
| Effective | pass | High pressure and stale observations alert; a crop-damage complaint docks neighbour standing and prices terms.
| Observable / recoverable | pass | Alert ids name the control/scout tools.
| Settled / durable | pass | Standing changes persist under the community invariant.
| Repeatable / economical | pass | Each damage episode is separately recorded with unique ids.

## Trace

- Engine: `wildlifeAlerts`, `wildlifeCropDamageComplaint`, `recordNeighbourComplaint`, `applyCommunityComplaintEvents`, `buildObservation`.
- Persisted state: community standing, complaint records.
- Ledger/NAV: standing multiplier on prices/terms.
- Exact symbols as above.

## Notes

No defect found.
