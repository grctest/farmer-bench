# Complaint

**Scope:** `recordNeighbourComplaint` writes one state-bound complaint with a unique id and a standing consequence.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — one durable complaint record and one bounded standing debit are written, but the recovery path over-restores and can answer the same spray-drift complaint twice.**

`recordNeighbourComplaint` collapses idempotency into a deterministic `ComplaintRecord.id` (`complaintRecordId`) and returns the unchanged state on a replay. `recordDriftComplaintAtMagnitude` uses a per-neighbour/day spray sequence key and files the record plus one standing debit computed from `complaintStandingDelta`. The defect is that the spray-drift `Notice` id (`NOTICE-SPRAY-DRIFT-...`) and the `ComplaintRecord` id (`COMPLAINT-SPRAY-...`) are different, while `respond_to_complaint` treats them as two independent things to answer. The schema also requires `neighbourId`, so the identifier exposed by the alert cannot be used alone.

## Gate evidence matrix

| Gate | Result | Evidence | Source | Class |
|---|---|---|---|---|
| Exposed | pass | `file_complaint`, `respond_to_complaint`, `get_community` and `get_reputation` are in `communityToolEntries`, admitted and phase-available; the spray-drift generator runs in engine code, not as a caller tool. | `src/farmbench/tools/registry/community.ts:424-517`, `:1662`, `:1816`; `src/farmbench/tools/registry.ts:203`, `:1006` | source-verified |
| Reachable | pass | Seven catalog neighbours exist at 0.4–4.2 km with `standing: 50`; completed sprays roll against `neighbourIsDriftExposed` and call `recordDriftComplaint`. | `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/engine/crop-interventions.ts:371-426` | source-verified |
| Executed | pass | `recordDriftComplaintAtMagnitude` computes `standingDelta = complaintStandingDelta('drift', effectiveMagnitude)`, calls `recordNeighbourComplaint` with `recordKey` `COMPLAINT-SPRAY-<neighbour>-<year>-<day>-<sequence>`, and increments `complaints` by one. Replaying the same order/neighbour is skipped by the `NOTICE-SPRAY-DRIFT` check. | `src/farmbench/engine/community.ts:1107-1147`, `:791-856`; `src/farmbench/engine/crop-interventions.ts:397-426` | source-verified |
| Effective | pass | `recordNeighbourComplaint` applies `complaintStandingDelta` through `adjustNeighbourStanding` (clamped 0..100) and mirrors the applied delta into the reputation graph; `communityStandingMultiplier`/`communityTermsMultiplier` and co-op premium read the post-complaint standing. | `src/farmbench/engine/community.ts:791-856`, `:146-157`; `src/farmbench/tools/registry/community.ts:697-712` | source-verified |
| Observable | pass | `get_community` returns per-neighbour `standing`, `band`, `complaints`, `complaintRecords`, plus `averageStanding` and `donationStandingPoints`; `communityAlerts` emits one alert per complaint notice with `enablingTool: respond_to_complaint`. | `src/farmbench/engine/community.ts:457-547`, `:1831-1856`; `src/farmbench/tools/registry/community.ts:497-514` | source-verified |
| Recoverable | **fail** | The alert lists `id: community:<noticeId>` and a message naming only the neighbour's display name; `respond_to_complaint` accepts `complaintId`/`noticeId` in the handler but `REQUIRED_TOOL_ARGS` demands `neighbourId`/`neighbour_id`/`counterparty_id` before the handler. Answering via the notice id then leaves the `COMPLAINT-SPRAY-*` record unconsumed and uses magnitude 1 instead of the recorded magnitude, so a second answer via the record is also accepted. | `src/farmbench/engine/community.ts:1831-1856`; `src/farmbench/tools/registry/community.ts:1816-1948`; `src/farmbench/tools/registry.ts:621-624`; `src/farmbench/runner/tool-validation.ts:251-290` | source-verified |
| Settled & durable | pass | `complaintRecords` is bounded to `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64`; `complaints` and `standing` are persisted and validated by `assertCommunity`. Records survive a JSON reload (existing committed test is evidence of shape, not current behaviour). | `src/farmbench/engine/community.ts:606-672`; `src/farmbench/engine/state/invariants-community.ts:17-73` | source-verified |
| Repeatable & economical | **partial** | Replay of the same spray order/neighbour is suppressed, but the notice/record id divergence makes a single drift complaint answerable twice (and at a default magnitude), turning a low-magnitude complaint into a net standing gain. | `src/farmbench/engine/community.ts:1107-1147`, `:1831-1856`; `src/farmbench/tools/registry/community.ts:1816-1948` | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `file_complaint` (required `neighbourId`; `kind`, `magnitude`); `respond_to_complaint` (handler accepts `complaintId`/`complaint_id`/`noticeId`, `neighbourId`, `kind`); `get_community` / `get_reputation` read the result |
| Registration & availability | `communityToolEntries` orders 83, 84, 88, 90; no `available`/`prerequisite`; `get_community`/`get_reputation` phase `*`, the mutations `M/A/E` |
| Dispatcher path | `validateToolArgs` enforces `REQUIRED_TOOL_ARGS.respond_to_complaint` before `invokeTool`; `normalizeToolArgKeys` mirrors snake_case aliases |
| Handler | `file_complaint` (`tools/registry/community.ts:1662`), `respond_to_complaint` (`:1816`), spray-drift filing in `applySprayDriftComplaints` (`engine/crop-interventions.ts:344`) |
| Engine mutation | `recordNeighbourComplaint` (`engine/community.ts:791`) → `adjustNeighbourStanding` (`:553`) → `mirrorNeighbourReputation`; `consumeComplaintRecord` (`:674`) and notice removal on response |
| Scheduler / Night caller | Spray completion (`engine/crop-operations.ts:1296`); causal/event complaints at Night (`community.ts:1729` → `lifecycle-night.ts:15`) |
| Persisted state / invariants | `NeighbourState.complaints`, `.complaintRecords`; `Notice` records with `code`/`neighbourId`; `completion` of `assertCommunity` (bounds for standing, complaints; records not checked) |
| Observation / alerts | `get_community` (`communityReport`), `communityObservationBlock.complaintChain` (keyed by notice id), `communityAlerts` (`enablingTool: respond_to_complaint`) |
| Ledger / NAV | A complaint itself posts no ledger row; standing flows into neighbour pricing (`communityStandingMultiplier`), co-op band, and `standingCents` in `environmentalQualityBreakdown` |
| Exact source symbols | `recordNeighbourComplaint`, `complaintRecordId`, `complaintStandingDelta`, `recordDriftComplaintAtMagnitude`, `complaintKindForNotice`, `consumeComplaintRecord` |
| Evidence class | source-verified; no runtime probe |

## Traced gaps

- **NSC6-01 (High, new): spray-drift notice and record use different ids.** `applySprayDriftComplaints` creates notice `NOTICE-SPRAY-DRIFT-<orderId>-<neighbourId>` (`crop-interventions.ts:412`), while `recordDriftComplaintAtMagnitude` keys the record `COMPLAINT-SPRAY-<neighbourId>-<yearIndex>-<day>-<sequence>` (`community.ts:1133`). `respond_to_complaint` resolves by `complaintId` against `findComplaintRecord` first and notices second (`community.ts:661-672`; registry `:1816-1840`). Answering the alert id therefore finds no record, charges `complaintStandingDelta(kind, 1)` instead of the persisted magnitude (`record?.magnitude ?? 1`), restores `min(12, debit)` for that defaulted magnitude, and removes only the notice. The record remains and can be answered a second time (`consumeComplaintRecord` only runs when `record` was found). With the drift magnitude band of 0.25–0.75 (`events-breadth.ts:45`), a magnitude-0.6 complaint is a 4-point debit but the notice path restores 6 and the record path restores 4 more: a single complaint can yield a net standing gain. `complaintChain` also misses the record (`recordsById.get(notice.id)`), so its `standingDelta`/`evidenceBand` disagree with the actual record.
- **NSC6-04 (Medium, new): the response schema demands `neighbourId`.** `REQUIRED_TOOL_ARGS.respond_to_complaint` requires one of `neighbourId`, `neighbour_id`, `counterpartyId`, `counterparty_id` (`tools/registry.ts:621-624`), although the handler accepts `complaintId`/`noticeId` and resolves the neighbour from the persisted complaint (`community.ts:1816-1840`). The dispatcher rejects a natural `respond_to_complaint({ complaintId })` call with `VALIDATION_ERROR` before the handler runs (`runner/tool-validation.ts:251-290`). The alert also exposes only `id: community:<noticeId>` (prefixed) and a display name, not the raw id or `neighbourId`.
- **NSC6-08 (Low, new): complaint records escape invariant validation.** `assertCommunity` validates neighbour standing and `complaints` count, but not `complaintRecords` (`invariants-community.ts:17-73`). The record array bound, id uniqueness and magnitudes are enforced only at the writer, not re-checked by the invariant hub.
- **Resolved items not re-reported:** persisted `ComplaintRecord`s exist and are read by response/observation; complaint kind is derived from the persisted record or notice (`complaintKindForNotice`), so a caller cannot relabel a complaint by passing `kind`.

## Findings referenced

- NSC6-01 (High): spray-drift notice/record id divergence enables double answer and default-magnitude over-restoration.
- NSC6-04 (Medium): `respond_to_complaint` schema requires `neighbourId`.
- NSC6-08 (Low): `assertCommunity` does not validate persisted complaint records.

