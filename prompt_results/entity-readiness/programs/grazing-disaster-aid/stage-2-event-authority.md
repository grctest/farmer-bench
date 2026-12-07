# Stage 2 - Event authority

**Verdict: Partially functional.**

`FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` require an active qualifying event on
the loss day, but the event list is shared with feed aid and carries no forage-loss
magnitude, so any listed event (including a heat wave or cold snap) authorizes a grazing
claim with no evidence that forage was actually lost.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | event id list | `disaster-aid.ts:11-19` | source-verified |
| Executed | event must be active over loss day | `disaster-aid.ts:121-144`, `:365-373` | source-verified |
| Executed | event kind membership enforced | `disaster-aid.ts:131-136` | source-verified |
| Executed | filing loss day drives the event check | `disaster-aid.ts:136`, `:162` | source-verified |
| Effective | no forage-loss amount from state | `disaster-aid.ts:355-373` | source-verified |
| Observable | `UNLINKED_EVENT` with status enabling tool | `disaster-aid.ts:365-373`; `logistics.ts:2157-2167` | source-verified |

## Trace

- **Public tools**: filing and claim.
- **Handler**: filing checks `disasterEventActiveOnDay(state, eventId, lossDay)`
  (`logistics.ts:2157`); claim re-checks via `evaluateDisasterAid` (`disaster-aid.ts:365`).
- **Engine mutation**: none; the decision gates the receivable.
- **Scheduler/Night**: `grantReceiptsNight`.
- **Persisted state**: filing, pool, recovery.
- **Observation**: `UNLINKED_EVENT`.
- **Ledger/NAV**: none on rejection.

## Notes

The event is matched by `eventId` and `yearIndex` only (`disaster-aid.ts:127-130`);
`startTick`/`expiresAtTick` define the day coverage. There is no `grazing` vs `feed`
event partition and no pasture-specific event (e.g. `forage_failure` is available to both
kinds).
