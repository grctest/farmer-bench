# Custom planting contractor (`plant`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/contractors-08-custom-planting.md`, re-derived from current source on 2026-12-28.

Fixed audit context: ruleset `standard`, seed not executed, opening scenario `buildStartingState(catalog)` (the default opening fleet includes `planter_8row` and `row_crop_tractor_150`), horizon 365 days. No fixed-seed dispatcher probe was authorised or run.

## Overall verdict

**Partially functional** (source-verified).

- **Technical support: Partial.** The service identity, seeded weekly pool, Gaussian booked share, rate curve and ceiling, 8-week quote surface, booking/quote gate, cancellation forfeiture, reputation factor, ledger/NAV settlement, observation and enabling-tool redirection all exist and are wired end to end. Two wiring gaps break the loop:
  - the core loop is dead for the prompt's own persona: a farm that does not own a planter (or an operator) cannot execute `plant_field` against a booked `plant` hire, because the booking is never used to satisfy the machine/operator binding (**F-01, Critical**);
  - on the default zoned fields the camelCase `bookingId` alias is accepted by the validation gate but not carried into the work order, so the booking never binds at Night (**F-02, Medium**).
- **Economic result: not probed.** Source arithmetic proves capacity/price mechanics only; neither the 3,200¢/acre base nor one seed establishes economic viability.

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID and discovery | Fully functional (source-verified) |
| 2 | What it does vs what it only records | Partially functional — enabling path blocked without owned planter (F-01) |
| 3 | Seasonal capacity windows | Partially functional — capacity scan ignores soil-temperature/calendar gate (F-05) |
| 4 | Booking, lead time and capacity | Fully functional (source-verified) |
| 5 | Pricing, rate curve and reputation | Fully functional (source-verified) |
| 6 | Quality of service and enabling gates | Partially functional (F-01, F-02) |
| 7 | Cancellation, penalties and failure modes | Fully functional (source-verified) |
| 8 | Interaction with fields, herds, machines and staff | Partially functional (F-01, F-02) |
| 9 | Settlement, ledger and NAV | Fully functional (source-verified) |
| 10 | Standing and reputation | Partially functional (F-03 readout drift) |
| 11 | Observation and the next enabling tool | Partially functional (F-03, F-08) |
| 12 | Profit, invariants and repeatability | Not verifiable (no fixed-seed run); guard paths source-verified |

## Findings

| Id | Severity | Summary |
|---|---|---|
| F-01 | Critical | Booked `plant` crew-days are never used to satisfy the owned planter/operator binding; a planter-less persona cannot enable its own hire. |
| F-02 | Medium | Zoned `plant_field` accepts `bookingId`/`booking_id` in the gate but drops them from `effectData`. |
| F-03 | Medium | Opportunity/observation capacity strips misattribute multi-week bookings and use year 0 for booking quotes. |
| F-04 | Medium | Observation does not publish seed availability for the booked crop. |
| F-05 | Medium | Capacity scan (`nextWeekWithCapacity*`) checks capacity only, never the crop's soil-temperature or planting window. |
| F-06 | Low | Horizon is 8 weeks (current..+7), not the 9-week scan named in the prompt; docs pin 8. |
| F-07 | Low | `zoneStandPlanterParity` is exported with no source caller. |

Full detail, exact fixes and +/- regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor resolution and method
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-what-it-does-vs-records.md](02-what-it-does-vs-records.md)
- [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md)
- [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md)
- [05-pricing-rate-curve-reputation.md](05-pricing-rate-curve-reputation.md)
- [06-enabling-tool-gates.md](06-enabling-tool-gates.md)
- [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md)
- [08-field-herd-machine-staff.md](08-field-herd-machine-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Evidence classes: every claim here is `source-verified` against the current tree, or `historical` where it describes a prior audit note. No `runtime-probed` or `committed-artifact` claim is made.
- Read `lat.md/` current-implementation docs and the live `src/farmbench` code; no `plans/`, `deferred/`, or `lat.md/tests/` were used to establish current status.
- No `bun test`, full check chain, or live provider was run. `prior/` and `probes/` were untouched (they did not exist in this folder).
- Re-verification of the prompt's "current implementation notes": the external-labor gate, the Night +2/−3 settlement and C-03 are confirmed resolved in source; the "immediate hires still never persist crew-day drawdown" caveat is **not** true of current source (a `hire_contractor_crew:<year>:<week>:<service>` marker is persisted and read back by `bookedCrewDaysForWeek`), so it is not re-reported as open.
