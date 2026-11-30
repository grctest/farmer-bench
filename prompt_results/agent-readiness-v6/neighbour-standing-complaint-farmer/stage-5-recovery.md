# Stage 5 — Recovery

Mitigated drift and timely donations restore standing through live `respond_to_complaint` and donation paths; standing is persisted state and is therefore visible in the next season. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `respond_to_complaint` (registry/community.ts:1513-1625), `donate`, `get_community` |
| Reachable | Pass | complaint notices exist after drift/event/causal paths; cash for mitigation |
| Executed | Pass | `respond_to_complaint` consumes one notice and funds one priced mitigation |
| Effective | Pass | `standingRestored = min(12, debit)` mirrored to standing + reputation |
| Observable | Pass | `COMPLAINT_RESPONDED` notice, band, complaint count |
| Settled/durable | Pass | repair debit + cash credit posted once; standing persisted |
| Repeatable | Pass | notice removed on response; new season starts from persisted standing |

## Complete trace

- **Public tool / schema:** `respond_to_complaint` (order 90, `M/A/E`) args `complaintId`/`noticeId`, optional `kind`, `neighbourId`; returns `costCents`, `standingRestored`, `neighbourId`.
- **Registration / predicate:** `communityToolEntries` → `TOOL_REGISTRY`; `file_complaint` description names `respond_to_complaint`, `communityAlerts` publishes the enabling tool.
- **Handler:** `registry/community.ts:1522-1623` — unknown notice → `UNKNOWN_NOTICE`; neighbour mismatch → `NEIGHBOUR_MISMATCH`; insufficient cash → `INSUFFICIENT_FUNDS`; otherwise `applyCashLedger` then `mirrorNeighbourStanding` then removes the notice and appends `COMPLAINT_RESPONDED`.
- **Engine mutation:** `adjustNeighbourStanding` restores bounded standing; `recordCommunityReputation` mirrors delta; `applyCashLedger` posts `repairs` debit / `cash` credit.
- **Scheduler / Night:** complaint notices are created by `applyCommunityComplaintEvents` in `lifecycle-night.ts:24`; standing survives the year reset because it lives on `state.neighbours`.
- **Persisted state / invariants:** `state.notices`, `state.neighbours`, `state.reputation`, `state.ledger`.
- **Observation / alert:** `communityAlerts` enabling tool `respond_to_complaint`; `get_reputation` shows restored score/ band.
- **Ledger / NAV:** mitigation posts once; no NAV mint because cash is debited and standing only affects quality buckets.
- **Source symbols:** `registry/community.ts#respond_to_complaint:1516`, `community.ts#adjustNeighbourStanding:461`, `community.ts#mirrorNeighbourStanding` (registry:102).
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`. Historical stage analysis above is retained.
