# Stage 4 - Lag and dedupe

**Verdict: Partially functional.**

A filing is stored under an event/year key and a claim under a kind/event/field/year key,
and a repeat claim for the same key returns `ALREADY_FILED`. The 45-day lag is real only
when the report day plus 45 stays inside the year; near year end it is clamped.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | lag constant | `disaster-aid.ts:52-53` | source-verified |
| Executed | due day = min(365, reportedDay + 45) | `disaster-aid.ts:507` | source-verified |
| Executed | due year derived from the clamped day | `disaster-aid.ts:266-268` | source-verified |
| Executed | filing unique per event/year (replaces) | `disaster-aid.ts:88-108` | source-verified |
| Executed | claim dedupe key | `disaster-aid.ts#disasterAidDedupeKey` `:70-78`; check `:235-248` | source-verified |
| Effective | recovery key per event/field/year | `disaster-aid.ts:155-162` | source-verified |
| Observable | `ALREADY_FILED` | `disaster-aid.ts:242-247` | source-verified |

## Trace

- **Public tools**: `claim_disaster_aid`, `file_disaster_aid_documents`.
- **Handler**: computes `dedupeKey` and checks `applications.includes(dedupeKey)`
  (`disaster-aid.ts:235-248`).
- **Engine mutation**: appends `applicationId` and `dedupeKey` to
  `programsState.applications`, updates pool and recovery funds, appends a scheduled
  `grant_payment` (`:270-300`).
- **Scheduler/Night**: `grantReceiptsNight` pays when `dueDay === clock.day` and
  `dueYearIndex === clock.yearIndex` (`transfers-night.ts:232-239`).
- **Persisted state**: `applications`, `funds`, `scheduled`.
- **Observation**: `dueDay`, `dueYearIndex`, `lagDays` returned (`disaster-aid.ts:302-319`).
- **Ledger/NAV**: receivable at approval; cash at settlement.

## Notes

Because `evaluateDisasterAid` clamps `dueDay` to 365 (`disaster-aid.ts:507`) and the
caller derives `dueYearIndex` from that clamped value (`:266-268`), a claim reported on
day 330 is paid on day 365 (35 days later) rather than in the next year at 45 days.
