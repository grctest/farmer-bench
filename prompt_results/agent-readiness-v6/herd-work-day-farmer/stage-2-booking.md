# Stage 2: Booking

## Verdict

**Partially functional.** Booking charges and persists a muster record; it does not create a scheduler work order, so the agent must complete sessions explicitly.

## Public surface and trace

- **Public tool / action:** manage_herd_work action=schedule with herdId/herd_id, kind, optional day
- **Exact schema / aliases:** kind closed set hoof_trim/weigh/drench; trim aliases to hoof_trim; day finite 1..365.
- **Registration & availability predicate:** herdWorkToolEntries; operator qualification required for mutating actions (registry/herd-work.ts:110-126).
- **Handler:** schedule case (registry/herd-work.ts:130-152) -> scheduleHerdWorkDay.
- **Engine mutation:** scheduleHerdWorkDay (herd-work.ts:141) posts labor debit/cash credit and appends session with costCents.
- **Scheduler / Night caller:** No scheduler order; completion is a separate tool call.
- **Persisted state & invariants:** extendedSystems.herdWork.sessions; ledger.
- **Observation / alert:** ALREADY_CONTAINED on duplicate completion; alerts for due sessions.
- **Ledger / NAV settlement:** postLedgerEntry (ledger.ts:141) once at booking.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One entry (source-verified). |
| Reachable | Qualified operator and cash required (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Mustered record and cost persist (source-verified). |
| Observable | Due-session alerts (source-verified). |
| Settled | Ledger once (source-verified). |
| Repeatable | Cap MAX_HERD_SESSIONS (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Booking cost posted to ledger at schedule time | source-verified | herd-work.ts:177-205 |
| trim alias to hoof_trim; closed kinds | source-verified | tools/registry/herd-work.ts:133-135 |
| Operator qualification gate with enablingTool manage_workforce | source-verified | tools/registry/herd-work.ts:110-125 |
| No scheduler order created by booking | source-verified | no call to work-order APIs in schedule case |

## Notes

No additional stage-specific notes.
