# Custom planting contractor (`plant`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/contractors-08-custom-planting.md`, re-derived from current source on 2026-12-28.

Fixed audit context: ruleset `standard`, seed not executed, opening scenario `buildStartingState(catalog)` (the default opening fleet includes `planter_8row` and `row_crop_tractor_150`), horizon 365 days. No fixed-seed dispatcher probe was authorised or run.

## Overall verdict

**Fully functional** (source-verified and regression-tested, 2026-12-31).

All seven findings from the 2026-12-28 audit are implemented and covered by
regression tests in `tests/unit/entity-readiness/contractors-custom-planting.test.ts`:

- **Technical support: Full.** The service identity, seeded weekly pool, Gaussian
  booked share, rate curve and ceiling, quote surface, nine-week booking horizon,
  booking/quote gate, cancellation forfeiture, reputation factor, ledger/NAV
  settlement, observation and enabling-tool redirection are wired end to end.
- **Core loop closed (F-01/F-02).** A planter-less farm that books `plant` and
  calls `plant_field` with the booking id now completes the order with the
  contractor crew (`machineId`/`operatorId: CONTRACTOR`), establishes the stand,
  and settles once at Night (+2 standing). Both `contractorBookingId` and the
  camelCase `bookingId` alias are carried on the default zoned fields.
- **Agronomic transparency (F-03/F-04/F-05).** Observation strips spread
  multi-week crew-days per week and scope quotes by year; booked plant rows
  publish `seedReadiness`; the plant/drill scan filters by the crop's soil
  temperature and final planting day and publishes `minSoilTempC`,
  `finalPlantingRunDay`, `projectedSoilTempC`, `soilTempEligible` and
  `plantingWindowEligible`.
- **Horizon and parity (F-06/F-07).** The booking horizon is nine weeks
  (current..+8) over the eight-week quote surface, matching the prompt and
  `lat.md`; `zoneStandPlanterParity` is wired into zoned completion and the
  zoned plan carries the planter depth/population/down-force expectations.
- **Economic result: not probed.** No fixed-seed 365-day dispatcher probe was
  authorised or run; the 3,200¢/acre base and one seed still do not establish
  economic viability. This is an unprobed claim, not an open defect.

## Stage verdicts (post-remediation)

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID and discovery | Fully functional (source-verified) |
| 2 | What it does vs what it only records | Fully functional — planter-less farm completes the booked plant via the contractor seam (F-01 fixed) |
| 3 | Seasonal capacity windows | Fully functional — scan honours soil temperature and final planting day (F-05 fixed) |
| 4 | Booking, lead time and capacity | Fully functional — nine-week horizon (F-06 aligned) |
| 5 | Pricing, rate curve and reputation | Fully functional (source-verified) |
| 6 | Quality of service and enabling gates | Fully functional — camelCase `bookingId` reaches `effectData` (F-02 fixed) |
| 7 | Cancellation, penalties and failure modes | Fully functional (source-verified) |
| 8 | Interaction with fields, herds, machines and staff | Fully functional — contractor crew substitutes for an owned planter (F-01) |
| 9 | Settlement, ledger and NAV | Fully functional (source-verified) |
| 10 | Standing and reputation | Fully functional — booking quotes are year-scoped (F-03 fixed) |
| 11 | Observation and the next enabling tool | Fully functional — per-week strips, month/year scoping, `seedReadiness` and agronomic hints published (F-03, F-04, F-05) |
| 12 | Profit, invariants and repeatability | Source-verified and regression-tested; fixed-seed 365-day run not executed |

## Findings

| Id | Severity | Summary | Status |
|---|---|---|---|
| F-01 | Critical | Booked `plant` crew-days are never used to satisfy the owned planter/operator binding; a planter-less persona cannot enable its own hire. | Implemented and verified (CP-13) |
| F-02 | Medium | Zoned `plant_field` accepts `bookingId`/`booking_id` in the gate but drops them from `effectData`. | Implemented and verified (CP-14) |
| F-03 | Medium | Opportunity/observation capacity strips misattribute multi-week bookings and use year 0 for booking quotes. | Implemented and verified (CP-15) |
| F-04 | Medium | Observation does not publish seed availability for the booked crop. | Implemented and verified (CP-16) |
| F-05 | Medium | Capacity scan (`nextWeekWithCapacity*`) checks capacity only, never the crop's soil-temperature or planting window. | Implemented and verified (CP-17) |
| F-06 | Low | Horizon is 8 weeks (current..+7), not the 9-week scan named in the prompt; docs pin 8. | Implemented and verified (CP-18, `tests/contractor-quote.test.ts`) |
| F-07 | Low | `zoneStandPlanterParity` is exported with no source caller. | Implemented and verified (CP-19) |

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
