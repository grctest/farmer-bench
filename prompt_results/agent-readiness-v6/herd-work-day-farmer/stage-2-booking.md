# Stage 2 — Booking

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts#herdWorkToolEntries; schema: herdId/herd_id, kind (trim aliases to hoof_trim; closed hoof_trim/weigh/drench), optional day | source-verified |
| Reachable | Partially functional | livestock-only availability gate | source-verified |
| Executed | Partially functional | scheduleHerdWorkDay (engine/herd-work.ts:141); Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Posts cost and appends a muster session; no work-order or scheduler API called | source-verified |
| Observable and recoverable | Partially functional | Due-session alert; source symbols: tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Settled and durable | Partially functional | Session cost ledger posting; state/invariants: Session seam persisted, due-day validation | source-verified |
| Repeatable and economical | Partially functional | registry schedule case (tools/registry/herd-work.ts:130-152) calls scheduleHerdWorkDay but never creates a queued work order; unlike crop work there is no activation path. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_herd_work action=schedule (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | herdId/herd_id, kind (trim aliases to hoof_trim; closed hoof_trim/weigh/drench), optional day | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Availability predicate | livestock-only availability gate | source-verified |
| Handler | scheduleHerdWorkDay (engine/herd-work.ts:141) | source-verified |
| Engine mutation | Posts cost and appends a muster session; no work-order or scheduler API called | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | Session seam persisted, due-day validation | source-verified |
| Observation / alert | Due-session alert | source-verified |
| Ledger / NAV settlement | Session cost ledger posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

registry schedule case (tools/registry/herd-work.ts:130-152) calls scheduleHerdWorkDay but never creates a queued work order; unlike crop work there is no activation path. source-verified.

## Findings touching this stage

- **HW-01 [Medium, OPEN]** — Booking creates a muster record, not a scheduler work order

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
