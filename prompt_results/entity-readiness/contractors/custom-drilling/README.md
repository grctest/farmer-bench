# Custom drilling contractor (`drill`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/contractors-09-custom-drilling.md`, re-derived
source-first from the current `src/farmbench/**` and non-test `lat.md/` trees
on 2026-12-28.

Fixed audit context: ruleset `standard`; proposed seed
`custom-drilling-audit-2026-12-28`; opening scenario
`buildStartingState(catalog)` (opening fleet includes `planter_8row` and
`row_crop_tractor_150`); horizon 365 days / 1,460 ticks. No fixed-seed
dispatcher probe was authorised or run.

## Overall verdict

**Fully functional** (source-verified and test-verified after the
implementation pass of 2027-01-01).

Every finding from the original audit (F-01..F-14) is now implemented and
covered by an executed regression test — see the "Implementation status"
section of [findings-and-fixes.md](findings-and-fixes.md).

- **Technical support: Full.** The service identity, seeded weekly crew-day
  pool, Gaussian booked-share curve around peak week 6, 2800¢/acre base with
  the 2.5× ceiling, nine-week quote surface, booking/quote gate, 25%
  cancellation forfeiture, reputation factor, ledger/NAV settlement,
  observation and `plant_field` redirection are all wired end to end, and the
  three loop-breaking defects are fixed:
  - a booked `drill`/`plant` window now enables `plant_field` with no owned
    planter (`bindRunnableCropWorkOrder` binds the contractor), (**F-01**);
  - a drill already fulfilled by `plant_field` can no longer be cancelled for
    25%; `cancel_contractor_booking` answers `BOOKING_ALREADY_ENABLED` and the
    full locked cost settles at Night (**F-02**);
  - one price authority (`contractorPriceRateCents`) feeds every read surface
    and `bookContractor`, so the published quote is exactly the locked charge
    (**F-03**).
- **Economic result: not probed.** Source arithmetic and unit tests prove the
  capacity, pricing and settlement mechanics only; neither the 2800¢/acre base
  nor one seed establishes profitability for this service.

Evidence class: the original findings were `source-verified`; the
implementation pass adds runtime test evidence
(`tests/unit/entity-readiness/contractors-custom-drilling.test.ts`, 24 tests,
plus `tests/contractor-quote.test.ts`, 18 tests).

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID and discovery | Fully functional |
| 2 | What it does vs what it only records | Fully functional — a booked drill enables `plant_field` with no owned machine (F-01 fixed) |
| 3 | Seasonal capacity windows | Fully functional — the scan is capacity **and** soil-temperature bound (F-05, F-07 fixed) |
| 4 | Booking, lead time and capacity | Fully functional — nine-week horizon, per-week window gate (F-07, F-08 fixed) |
| 5 | Pricing, rate curve and reputation | Fully functional — published quote equals the locked rate (F-03 fixed) |
| 6 | Quality of service and enabling gates | Fully functional (F-01, F-06, F-12, F-13 fixed) |
| 7 | Cancellation, penalties and failure modes | Fully functional — a fulfilled drill cannot be cancelled for 25% (F-02, F-14 fixed) |
| 8 | Interaction with fields, machines and staff | Fully functional (F-01, F-13 fixed) |
| 9 | Settlement, ledger and NAV | Fully functional |
| 10 | Standing and reputation | Fully functional — readouts agree with the charge (F-04, F-03 fixed) |
| 11 | Observation and the next enabling tool | Fully functional (F-04, F-06, F-09, F-10 fixed) |
| 12 | Profit, invariants and repeatability | Invariants and repeatability verified by the executed unit tests; the 365-day fixed-seed profitability sweep was not run (out of scope / compute-limited) |

## Findings at a glance

| Id | Severity | Summary | Status |
|---|---|---|---|
| F-01 | High | A booked drill never substitutes for an owned plant-capable machine/operator; `plant_field` returns `NO_CAPABLE_EQUIPMENT` without one. | Implemented and verified |
| F-02 | High | A drill already fulfilled by `plant_field` can still be cancelled for 25%; the stand and seed remain. | Implemented and verified |
| F-03 | High | Published quote rates use reputation/own-booking-adjusted capacity; `bookContractor` locks the raw seeded rate, so quote ≠ charge. | Implemented and verified |
| F-04 | Medium | Observation/shared-market capacity strips omit NPC arena share + immediate-hire markers, and `get_shared_market` publishes two different figures. | Implemented and verified |
| F-05 | Medium | `nextWeekWithCapacity*` and `nextAvailableWeek` check capacity only, not the crop's soil-temperature/planting window. | Implemented and verified |
| F-06 | Medium | `buildObservation` does not publish seed availability for the booked crop. | Implemented and verified |
| F-07 | Low | Booking horizon is 8 weeks (current..+7), not the 9-week scan named in the prompt. | Implemented and verified |
| F-08 | Low | Multi-week window pre-check and `bookContractor` disagree on the first-week crew-days required. | Implemented and verified |
| F-09 | Low | Next-year/late-season drill bookings are quoted against the wrong week/year in observation and shared market. | Implemented and verified |
| F-10 | Low | `cancel_contractor_booking` accepts `id` in the handler but the provider schema omits it. | Implemented and verified |
| F-11 | Low | `CONTRACTOR_SERVICES` is module-local and carries ids only; labels live in `CONTRACTOR_SERVICE_LABELS`. | Implemented and verified |
| F-12 | Low | Written seed terms (`seedUnit`, omitted `seedUnits`) are only partially enforced by `contractorBookingForPlanting`. | Implemented and verified |
| F-13 | Low | The `drill` service has no agronomic distinction from `plant`; both run the same `plant_field`/row-planter path. | Implemented and verified (documented) |
| F-14 | Low | `cancel_contractor_booking` is external-labour-gated; a live booking cannot be cancelled if the flag is later disabled. | Implemented and verified |

Details, exact file/symbol fixes and positive/negative regression scenarios are
in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor resolution, method, evidence
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-and-discovery.md](01-identity-and-discovery.md)
- [02-hire-versus-field-effect.md](02-hire-versus-field-effect.md)
- [03-seasonal-capacity-windows.md](03-seasonal-capacity-windows.md)
- [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md)
- [05-pricing-rate-curves-reputation.md](05-pricing-rate-curves-reputation.md)
- [06-service-quality-enabling-gates.md](06-service-quality-enabling-gates.md)
- [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md)
- [08-interactions-fields-herds-machines-staff.md](08-interactions-fields-herds-machines-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-and-reputation.md](10-standing-and-reputation.md)
- [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Source-first: current `src/farmbench/**` and non-test `lat.md/` docs were
  read before any prior audit artefact. No `plans/` or `deferred/` docs were
  used to establish current status.
- Re-verification of the prompt's "current implementation notes": the
  external-labor gate (`availableToolsForState` + `EXTERNAL_LABOR_GATED_TOOLS`),
  the Night +2/−3 settlement (`CONTRACTOR_BOOKING_SETTLE_STANDING` /
  `CONTRACTOR_BOOKING_CANCEL_STANDING` in `settleDueContractorBookings` /
  `settleBookingForfeiture`) and the service labels/`PEAK_WEEK` wiring are
  confirmed resolved in source. The three remaining caveats are confirmed open
  and captured as F-01, F-02/F-03 and F-07/F-08/F-09.
- No `bun test`, full check chain, live model provider or dispatcher probe was
  run during the original 2026-12-28 audit. `prior/` and `probes/` were left
  untouched (neither exists here).

## Implementation pass (2027-01-01)

All 14 findings are implemented and verified. The custom-drilling test file
expanded from 13 to 24 tests (`bun test
tests/unit/entity-readiness/contractors-custom-drilling.test.ts` — 24 pass /
0 fail) with one regression per finding, `tests/contractor-quote.test.ts`
passes (18/18), `bunx biome check` is clean on the touched files, and
`bunx lat check` reports no diagnostics for the edited lat page. Details and
per-finding evidence are in the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) and the "Implementation
verification" section of [verification.md](verification.md).

