# Stage 7 — Safety, complaints and health of the relationship

This stage verifies that drift events become persisted complaints that lower standing, that both sides can raise/resolve complaints with specific rejection codes and recovery, and that repeated complaints escalate rather than being a log-only notice.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Drift event → persisted complaint → standing drop | `get_drift_risk` (read); `file_complaint` `kind=drift` | order 91 / 88, phase `*` / `M/A/E` | `applySprayDriftComplaints` skips non-sensitive farms; `recordNeighbourComplaint` docks standing and increments `complaints` | spray work-order completion calls `applySprayDriftComplaints`; night causal path also can raise complaints | `neighbours[].complaints` integer, standing bounded | `SPRAY_DRIFT_COMPLAINT` notice; `communityAlerts` enabling tool `respond_to_complaint` | standing affects later terms + `standingCents` NAV | `engine/crop-interventions.ts#applySprayDriftComplaints:255`, `engine/community.ts#recordNeighbourComplaint:355` | source-verified (gap for Hansen) |
| `file_complaint` and `respond_to_complaint` raise/resolve with specific codes | `file_complaint` `neighbourId`, `kind`, `magnitude`; `respond_to_complaint` `complaintId`/`noticeId`, `kind`, `neighbourId` (per-tool closed schema exposes only `complaintId`, `kind`) | orders 88/90, phase `M/A/E` | file docks standing + writes reputation; respond consumes notice, posts `repairs` cost, restores standing | night notices created by `applyCommunityComplaintEvents` | notices persisted; standing bounded | `UNKNOWN_NOTICE`, `UNKNOWN_NEIGHBOUR`, `INSUFFICIENT_FUNDS` rejections; `COMPLAINT_RESPONDED` notice | balanced `repairs` debit post | `tools/registry/community.ts#file_complaint:671`, `#respond_to_complaint:850` | source-verified |
| Repeated complaints escalate | `complaints` counter increments per complaint; no decay | n/a | `recordNeighbourComplaint` increments count; night dedupe windows prevent same-day spam | n/a | `complaints` integer >=0 | `communityReport` shows count | no direct ledger post per complaint | `engine/community.ts#recordNeighbourComplaint:355`, `invariants-community.ts:41` | source-verified |
| Complaint has economic consequences | via standing→price and `standingCents` | n/a | complaint lowers standing; terms worsen | n/a | n/a | n/a | n/a | `engine/scoring.ts:366`, `engine/community.ts#communityTermsMultiplier:106` | source-verified |

## Full trace

**Public tool/action and exact schema.** `file_complaint` generated schema exposes `kind`, `neighbourId` and common keys; `magnitude` is present in the broad validation key set (`ALL_TOOL_ARG_KEYS`/`VALIDATION_ARG_KEYS`, input-schema-fallbacks.ts:404) but absent from the per-tool closed provider schema (NF-13). `respond_to_complaint` schema exposes `complaintId`, `kind`; `neighbourId` is absent from its per-tool closed schema.

**Registration/availability predicate.** Both single registrations, phase `M/A/E`, no availability predicate. `get_drift_risk` is phase `*`.

**Handler and engine mutation.** `file_complaint.invoke` validates `kind` against `COMMUNITY_COMPLAINT_KINDS`, computes `complaintStandingDelta(kind, magnitude)`, calls `recordNeighbourComplaint`, then `adjustReputation`. It does **not** create a notice, so it cannot be answered by `respond_to_complaint` (which is fine, as it is farm→neighbour). Neighbour→farm complaints come from `applySprayDriftComplaints`, night causal signals, wildlife and security signals, and event complaints; each writes a notice and docks standing through `recordNeighbourComplaint`.

`respond_to_complaint.invoke` finds a matching complaint notice, derives cost from `Math.abs(complaintStandingDelta(kind)) * 100` (min 100), posts a `repairs` debit, restores up to 12 standing through `adjustNeighbourStanding`, removes the notice and appends `COMPLAINT_RESPONDED`. Critically, its neighbour is chosen as caller `neighbourId` ?? `nearestSensitiveNeighbour(state)?.id` ?? `state.neighbours[0]?.id`, ignoring the original complaint target — for Hansen (plain farm, `sensitiveCrop:false`) this resolves to the creek/apiary, not Hansen (NF-08).

**Scheduler/Night caller.** `applyCommunityComplaintEvents` is called from `finance/lifecycle-night.ts#communityComplaintsNight:17`. `applySprayDriftComplaints` is called on spray work-order completion (`crop-interventions.ts` caller chain).

**Persisted state and invariants.** `complaints` is a bounded-nonnegative integer (`invariants-community.ts:41`); standing is 0–100. Notice ids are deterministic and deduped (`NOTICE-COMPLAINT-<event.id>`, `NOTICE-CAUSAL-...`, `NOTICE-SPRAY-DRIFT-...`).

**Observation/alert.** `communityAlerts` surfaces every complaint notice with `enablingTool: 'respond_to_complaint'` (community.ts:974). `get_community` shows band and complaint count.

**Ledger/NAV settlement.** The response posts a balanced `repairs` expense (cash down, no mint). Standing damage/restore flows into `standingCents` NAV adjustment and future trade terms.

**Hansen-specific spray gap.** `applySprayDriftComplaints` skips any neighbour with `!sensitiveCrop && kind !== 'beekeeper' && kind !== 'water_body' && kind !== 'town'` (crop-interventions.ts:258). `driftComplaintRisk` likewise gives a plain farm with `sensitiveCrop:false` sensitivity 0 (community.ts:395–404). Hansen is exactly that: `kind: farm`, `sensitive_crop: false`, 0.8 km north. So a spray event cannot create a drift complaint against Hansen, and "notify before spraying" has no consequence for this relationship (NF-07).

## Stage verdict

**Partially functional.** Complaints are persisted, bounded, observable, economically consequential and recoverable through `respond_to_complaint`. But the path that should most directly involve this neighbour — spray drift from an adjacent field — explicitly excludes it, and the response tool can restore the wrong neighbour's standing. `file_complaint.magnitude` is caller-controlled/unbounded (NF-09). Repeated complaints do escalate through the counter (not log-only), which passes.

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial (NF-07/NF-08); Observable pass; Settled pass; Repeatability not probed.
