# Stage 6 - Outage and grid interaction

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do an outage and a storm change whether export is possible, does a grid-down meter mint no export cash, and does the agent see the outage and the next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Outage entry | `report_grid_outage` tool (`operations.ts:831-872`) -> `reportGridOutage` (`power-system.ts:248-327`), bounded 1..`MAX_OUTAGE_DAYS = 30`, refuses `ALREADY_OUT` unless `extend`. |
| Storm | `stormOutageDays(eventId, severity)` returns 1-4 days for storm/derecho/hail/blizzard/winter_storm, null otherwise (`power-system.ts:448-457`); `reportStormGridOutage` (`:464-474`) is the event-system entry point. |
| Night advance | `advancePowerNight` (`:363-436`) decrements the outage, burns generator fuel when carrying, emits `OUTAGE_FUEL_EXHAUSTED`. |
| Power availability | `powerAvailable` (`:236-245`) is true with grid up, or generator usable and capacity >= load. |
| Export gate | `settlePowerExport` refuses `!power.gridUp` with `GRID_DOWN`, `enablingTool: get_power_status`, leaving meter and cash (`:661-671`); the tool maps it to `PRECONDITION_FAILED` (`diversification.ts:133-138`). |
| Observation | `get_power_status` reports the power record, `available`, outage hazard, generator reserve alert (`operations.ts:907-942`). |
| Exact symbols | `reportGridOutage`, `stormOutageDays`, `advancePowerNight`, `powerAvailable`, `settlePowerExport`. |

## Trace

1. An outage sets `gridUp: false` with a bounded remaining count; a storm event sets it with a causal id.
2. During the outage, energy settlement may still credit the meter, but `settlePowerExport` refuses - the meter is preserved, no cash is minted.
3. Each Night decrements the outage and burns fuel when the generator carries load; when it ends `gridUp` returns true.
4. The agent sees the outage in `get_power_status` and is pointed there by the refusal.

## What holds

- A grid-down meter cannot mint export cash.
- The outage is durable and decays on the Night path.
- Recovery is automatic when the outage ends or after `extend`/wait.

## Gaps

- The quote is still published as `creditCents` while the grid is down, without an "unsettleable" marker (EN-PE-03).
