# Stage 2 — Complaint (one state-bound record, one standing debit)

**Stage verdict:** **fully functional.** A drift event from a completed spray records one complaint with a unique id, a persisted `ComplaintRecord`, a bounded standing debit and a mirrored reputation write. The agent-facing `file_complaint` tool is provider-visible, and its generated provider schema does expose `kind` and `magnitude` (see the schema note below). The nightly complaint chains (event, causal, wildlife, security) are live from the finance Night composer. No runtime probe was run.

## Full trace

| Layer | Current reality | Evidence class |
|---|---|---|
| Public tool / action | `file_complaint` (community, M/A/E, order 88) — farm-to-neighbour complaint; `respond_to_complaint` (order 90) answers a complaint against the farm. Provider schema generated; `REQUIRED_TOOL_ARGS['file_complaint']` requires one of `neighbourId`/`neighbour_id`/`counterpartyId`/`counterparty_id` (`registry.ts:602-604`). | source-verified |
| Exact schema | `fallbackArgKeysFor('file_complaint')` merges `TOOL_ARG_KEYS_BY_NAME` + `COMMUNITY_COUNTERPARTY_ARG_KEYS` + `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1401-1420`, maps at 43-84, 207-214, 1199+), which includes `kind` and `magnitude`. Although `mutationToolArgKeys` (`registry.ts:392-412`) would narrow them away, `file_complaint` has `REQUIRED_TOOL_ARGS` (`registry.ts:602-604`), so `withRequiredArgs` re-adds the full `fallbackArgKeysFor` set into the provider `inputSchema` (`registry.ts:738-786`, called at 861). The provider surface therefore exposes neighbour id alternatives, `kind` and `magnitude`. | source-verified |
| Registration / availability | `communityToolEntries` (`registry/community.ts:1614-1683` for `file_complaint`, 1770-1899 for respond), no placeholder → admitted in M/A/E. | source-verified |
| Handler | `file_complaint.invoke` (`registry/community.ts:1622-1681`) clamps magnitude (1640), derives `complaintStandingDelta` (1644-1647), builds a deterministic `recordId` (1648-1655), dedupes via `findComplaintRecord` (1656), and calls `recordNeighbourComplaint` (1659-1664). | source-verified |
| Engine mutation | `recordNeighbourComplaint` (`community.ts:788-852`): clamps magnitude, builds a `ComplaintRecord` (`complaintRecordId`, 621-634) keyed by neighbour/kind/magnitude/day/year/source or a caller `recordKey`, refuses duplicate ids (814-824), computes the delta (`complaintStandingDelta`, 191-198), calls `adjustNeighbourStanding` (828, 550-573), mirrors the *applied* delta into reputation (832-838, `mirrorNeighbourReputation` 771-786), increments `complaints` and appends the record to the bounded 64-record window (842-849). | source-verified |
| Scheduler / Night caller | Spray settlement: `crop-operations.ts#applySprayWorkOrder` (1249-1259) → `crop-interventions.ts#applySprayDriftComplaints` (344-438) → seeded exposure roll (390-396) → `recordDriftComplaint` (`community.ts:1070-1095`) → `recordDriftComplaintAtMagnitude` (1104-1145) → `recordNeighbourComplaint`. Night chains: `finance/lifecycle-night.ts#communityComplaintsNight` (15-27) → `community.ts#applyCommunityComplaintEvents` (1638-1737), composed by `finance-system.ts:159`. | source-verified |
| Persisted state / invariants | `NeighbourState.complaints`, `NeighbourState.complaintRecords` (seam, `community.ts:636-655`), `notices[]`, `reputation.counterparties['neighbour:<id>']`. `assertCommunity` (`state/invariants-community.ts:17-66`) bounds standing/complaints; `assertStandingReloadRoundTrip` (`invariants-standing-reload.ts:22-96`) checks standing, multiplier, reputation keys and zero-delta reload. | source-verified |
| Observation / alert | `communityReport` (`community.ts:454-547`) publishes `complaintRecords`, per-neighbour `complaints`, band and standing; `communityAlerts` (1739-1764) emits each complaint notice with `enablingTool: 'respond_to_complaint'`; wired into `observe-views.ts:5088`. `complaintChain` (1424-1498) projects kind/source/delta from persisted records. | source-verified |
| Ledger / NAV settlement | A complaint docks neighbour standing; `scoring.ts#environmentalQualityBreakdown` (629-653) prices each standing point away from neutral at `STANDING_CENTS_PER_POINT = 400` (413-414). The spray complaint posts no separate cash fine at this stage. | source-verified |
| Exact symbols | `community.ts#recordNeighbourComplaint` 788-852, `#complaintRecordId` 621-634, `#complaintStandingDelta` 191-198, `#recordDriftComplaint` 1070-1095, `#recordDriftComplaintAtMagnitude` 1104-1145, `#applyCommunityComplaintEvents` 1638-1737, `#complaintKindForNotice` 728-740, `#complaintKindForNoticeCode` 701-711; `crop-interventions.ts#applySprayDriftComplaints` 344-438, `#sprayComplaintMagnitude` 325-328. | source-verified |

## Unique id / single-shot proof (source-derived)

A spray complaint uses `recordKey = COMPLAINT-SPRAY-<neighbour>-<year>-<day>-<spraySequence>` (`community.ts:1130`) and a notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` (`crop-interventions.ts:412`). `recordNeighbourComplaint` returns unchanged state when a record with that id already exists (814-824), and `applySprayDriftComplaints` skips when the notice id already exists (413). A replay therefore cannot double-dock. `file_complaint` similarly dedupes by its deterministic `recordId` (`registry/community.ts:1656-1659`).

## Gates

| Gate | Result | Notes |
|---|---|---|
| Exposed | PASS | `file_complaint` is visible and its provider schema exposes neighbour id, `kind` and `magnitude` via `withRequiredArgs`. Spray-side complaint recording is handler-driven, not agent-authored. |
| Reachable | PASS | Exposed neighbours and a seeded spray exposure roll make a drift complaint reachable; night causal/event chains also fire. |
| Executed | PASS | One complaint record + one standing debit per event; source-derived single-shot guards. |
| Effective | PASS | Standing delta is clamped and mirrored into reputation; NAV bucket prices it. |
| Observable and recoverable | PASS | `get_community` + `communityAlerts` disclose count, band, kind and `respond_to_complaint`. |
| Settled and durable | PASS | Complaint record, standing and reputation persist in `FarmState` and survive snapshot reload. |
| Repeatable and economical | PASS | Deterministic ids/keys; no duplicate debit. |

## Evidence matrix

| Claim | Source symbol / location | Class | Verdict |
|---|---|---|---|
| One state-bound complaint with a unique id | `community.ts#complaintRecordId`, `#recordNeighbourComplaint` 788-852 | source-verified | confirmed |
| Standing consequence is a single clamped debit | `community.ts#complaintStandingDelta` 191-198, `#adjustNeighbourStanding` 550-573 | source-verified | confirmed |
| Drift event is the live caller | `crop-interventions.ts#applySprayDriftComplaints` 344-438 | source-verified | confirmed |
| Complaint kind is notice-derived when recorded | `community.ts#complaintKindForNotice` 728-740, `registry/community.ts#respond_to_complaint` 1793-1799 | source-verified | confirmed |
| Agent can specify complaint kind/magnitude via provider schema | `registry.ts#withRequiredArgs` 738-786 (re-adds `fallbackArgKeysFor` for `REQUIRED_TOOL_ARGS['file_complaint']` 602-604) vs handler reads at `registry/community.ts:1629,1639` | source-verified | confirmed |
| Runtime complaint count on seed 3 | — | runtime-probed | **not re-probed** |
