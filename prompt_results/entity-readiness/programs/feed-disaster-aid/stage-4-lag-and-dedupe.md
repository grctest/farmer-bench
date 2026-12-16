# Stage 4: Lag and dedupe

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Claim tool returns `dueDay`, `dueYearIndex`, `lagDays` and schedules `grant_payment` | `disaster-aid.ts:302-335` |
| Reachable | Dedupe key must be absent from `programsState.applications` | `disaster-aid.ts:250-263` |
| Executed | Dedupe key `disasterAidDedupeKey(kind,event,field,year)` appended with the claim | `disaster-aid.ts:289` |
| Effective | Second identical claim returns `ALREADY_FILED` with no posting | `disaster-aid.ts:257-262` |
| Observable | `ALREADY_FILED` carries the dedupe key | same |
| Settled | Cash arrives through the scheduled `grant_payment` at `dueDay`/`dueYearIndex` | `disaster-aid.ts:281-314`; `transfers-night.ts:270` |
| Repeatable | **Different `fieldId` yields a different key** | `disaster-aid.ts:250-255` |

## Trace and notes

- **F-02 (High):** both the dedupe key and the recovery key include the optional `fieldId` (`disaster-aid.ts:163-169`; `disasterAidDedupeKey`); the filing is per event/year with no field. A caller can claim the same event repeatedly by naming different fields (or none), each with its own cap and dedupe slot.
- **F-03 (Low):** `dueDay: Math.min(365, reportedDay + LAG_DAYS)` (`disaster-aid.ts:524`) silently shortens the 45-day lag for a claim filed after day 320; the year roll uses the clamped day.
- The receivable posts immediately and the scheduled item carries the cash; a second claim is blocked only by the key above.

Findings: F-02, F-03.
