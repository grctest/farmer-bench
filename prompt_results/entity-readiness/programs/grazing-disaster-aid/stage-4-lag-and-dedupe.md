# Stage 4 - Lag and dedupe

**Verdict: Partially functional.**

The notice window, 45-day lag intent, and per-key dedupe are present, but the lag clamps
at day 365 and the dedupe key is field-scoped, so a second claim for the same event under
a different `fieldId` is not refused.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | notice and lag constants | `disaster-aid.ts:42-53` | source-verified |
| Executed | notice window | `disaster-aid.ts:374-384` (but `reportedDay` is caller-supplied, `tools/registry/disaster-aid.ts:112`) | source-verified |
| Executed | due day clamped | `disaster-aid.ts:507`; `tools/registry/disaster-aid.ts:266-268` | source-verified |
| Executed | dedupe key includes kind/event/field/year | `tools/registry/disaster-aid.ts:71-78` | source-verified |
| Executed | `ALREADY_FILED` on repeat | `tools/registry/disaster-aid.ts:235-248` | source-verified |
| Effective | filing replaces per event/year | `disaster-aid.ts:88-108` | source-verified |

## Trace

- **Public tools**: `claim_disaster_aid`, `file_disaster_aid_documents`.
- **Handler**: builds `dedupeKey` from `kind`, `eventId`, optional `fieldId`, year
  (`tools/registry/disaster-aid.ts:235-240`).
- **Engine mutation**: appends `dedupeKey` to applications and a scheduled grant.
- **Scheduler/Night**: `grantReceiptsNight` matches `dueYearIndex`/`dueDay`
  (`transfers-night.ts:232-239`).
- **Persisted state**: `applications`, `funds`, `scheduled`.
- **Observation**: `dueDay`, `dueYearIndex`, `lagDays`.

## Notes

Because `dueDay` is clamped (`disaster-aid.ts:507`), a claim on day 340 is paid on day 365
instead of 45 days later in the next year.

The dedupe helper lives in the tool registry (`src/farmbench/tools/registry/disaster-aid.ts:71-78`); the original matrix placed it under engine `disaster-aid.ts`, which was a stale reference.
