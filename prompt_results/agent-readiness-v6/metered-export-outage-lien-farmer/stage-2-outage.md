# Stage 2 — Outage

**Claim under test:** the seeded `power_outage` event cuts grid power for its documented multi-day window, pauses export and reports an actionable incident.
**Verdict:** **Fully functional** (with the MEX-02 accrual leak carried from stage 1). The event is rolled and staged on Night, opens a real incident, flips `power.gridUp=false` for a bounded 3-day window, blocks export settlement with `GRID_DOWN`, and emits notices with enabling tools.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Public tool / exact schema | `report_grid_outage` (operations domain, phase `*`, `operations.ts:930-972`); `arm_disaster_campaign`/`armCatalogEvent` (`events.ts`); `respond_to_incident` / `get_incident_status` (emergency-response registry) | source-verified |
| Registration / availability predicate | `report_grid_outage` is a registry entry with no hidden prerequisite; event arming is through `eventsToolEntries` | source-verified |
| Handler | `reportGridOutage` (`power-system.ts:246-325`); event onset `createEventSystem.run` (`events.ts:1102-1176`) and background roll (`events.ts:1246-1275`) | source-verified |
| Engine mutation | `gridUp:false`, `outageDaysRemaining`, normalized `cause` (`power-system.ts:306-324`); incident state via `openIncident` (`events.ts:1123`) | source-verified |
| Scheduler / Night caller | `createEventSystem` Night run gates on `clock.phase === 'night'` (`events.ts:1230-1233`); `advancePowerNight` from `runNightAutomations` (`automation.ts:859`) | source-verified |
| Persisted state / invariants | `PowerState.gridUp/outageDaysRemaining/cause`; `MAX_OUTAGE_DAYS = 30` (`power-system.ts:116`); event window `startTick`/`expiresAtTick` | source-verified |
| Observation / alert | `STORM_GRID_OUTAGE`, `GRID_OUTAGE_REPORTED`, `INCIDENT_POWER_OUTAGE_OPENED` notices (`events.ts:1133-1141,1155-1174,1257-1274`); `get_power_status` publishes `outageHazard`, days, reserve alert | source-verified |
| Ledger / NAV | No cash at onset; outage fuel is posted only on carried nights (`advancePowerNight` L376-391); NAV continuity is opt-in (`applyPowerAvailabilityBucket` L217-230) | source-verified |

## Complete trace (source-verified)

1. **Exposed.** `report_grid_outage` is a public operations tool (`operations.ts:930-972`); `power_outage` is a catalog event (probability 0.20 in `catalog/data/events/events.json`, committed-artifact) and is also reachable through `arm_disaster_campaign` (`events.ts#armCatalogEvent`). The narrow strategy's outage is therefore both manually triggerable and seeded.
2. **Reachable.** `createEventSystem` rolls events each Night; `GRID_OUTAGE_EVENT_IDS` (`events.ts:423-425`) contains the storm ids plus `'power_outage'`. `isEventActive` uses an inclusive start / exclusive expiry tick, so effects hold for the whole window.
3. **Executed.** For each triggered outage event, `events.ts:1144-1176` calls `reportStormGridOutage` (storm ids) or `reportGridOutage(base, stormOutageDays('storm', severity) ?? GRID_OUTAGE_DAYS, event.eventId)`. Independently, the Night background roll picks `outageDay = 1 + floor(uniform(seed,'events',year,'grid-outage-day',0)*365)` and `rolls = uniform(...,'grid-outage-roll',0) < GRID_OUTAGE_ANNUAL_PROBABILITY`, then calls `reportGridOutage(next, GRID_OUTAGE_DAYS)` (`events.ts:1246-1255`). `GRID_OUTAGE_DAYS = 3` (L97) — the documented multi-day window. `reportGridOutage` sets `gridUp:false` and stores the normalized cause (`power-system.ts:287-324`).
4. **Effective.** With `gridUp:false`, `powerAvailable` (`power-system.ts:233-242`) returns false unless a usable generator covers the installed load, so automated chores are gated; `settlePowerExport` returns `GRID_DOWN` with `enablingTool:'get_power_status'` (L659-669), leaving the meter balance intact. `powerLoadSheddingPolicy` is `'skip_all'` (L764).
5. **Observable and recoverable.** The onset emits `STORM_GRID_OUTAGE` / `GRID_OUTAGE_REPORTED` and, for event-driven outages, `INCIDENT_POWER_OUTAGE_OPENED` with "use respond_to_incident to mitigate" (`events.ts:1114-1142`). `get_power_status` discloses `power` state, `available`, `lowReserveAlert`, `exportQuote` and the `outageHazard` (days 3, probability 0.25). The event notice carries days-to-onset and an enabling tool (`createEventSystem` wiring, lat.md/events-markets.md#Events).
6. **Settled and durable.** `advancePowerNight` decrements `outageDaysRemaining` and restores `gridUp` when it reaches 0 (`power-system.ts:369-395`), clearing the cause on the final night (L371, L393). Each carried night either posts fuel cost or, if fuel is exhausted, emits `OUTAGE_FUEL_EXHAUSTED` with `enablingTool:'refuel_generator'` (L401-423). Repeated Nights cannot double-post: fuel cost is a ledger entry on the night it is consumed, and the meter is untouched by `advancePowerNight`.
7. **Repeatable and economical.** Outages are year-keyed (`GRID_OUTAGE-${year}-${day}` notice ids; `uniqueNoticeId` dedupe), so a second season rolls a fresh outage without carrying state. Technical support is source-verified; economics (loss of export revenue vs fuel cost) is not re-probed.

## Resolved item confirmed at this stage (do not re-report)

`reportGridOutage` normalizes `cause` against `STORM_OUTAGE_EVENT_IDS`, `'power_outage'`, `'unspecified'`, `'unclassified'` and preserves the prior cause on `extend` (`power-system.ts:287-302`) — the M104-01 fix is present in current source (source-verified).

## Gap at this stage

**MEX-02 (Low)** — the outage pauses *settlement* but not *accrual*: `settleEnergyContracts` credits the export meter without a `gridUp` check (`diversified-enterprises.ts:1062-1065`). If the agent calls `settle_energy_contracts` on the day-365 settlement due date while the 3-day outage is active, the export balance grows despite the grid being down and is cashable after recovery. The safe helper `creditStandalonePowerSurplus` checks `gridUp` but has no posting caller. See `findings-and-fixes.md` for the exact fix and regressions.

**Source document note:** lat.md/machinery-labor.md states "Export metering survives outages ... while a live meter stays intact" — the balance *survives* as intended; the defect is that it also *accrues*. lat.md/events-markets.md gives catalog grid-outage probability 0.20, while the independent background roll uses `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` (`events.ts:94`); both are published constants and the catalog remains the event authority, so this is not reported as an open finding.

**Evidence class for all source claims above: source-verified.** Event probability table: committed-artifact. No runtime claim is made.
