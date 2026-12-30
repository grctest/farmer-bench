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

**Partially functional** (source-verified).

- **Technical support: Partial.** The service identity, seeded 20-crew-day
  weekly pool, Gaussian booked-share curve around peak week 6, 2800¢/acre base
  with the 2.5× ceiling, 8-week quote surface, booking/quote gate, 25%
  cancellation forfeiture, reputation factor, ledger/NAV settlement,
  observation and `plant_field` redirection all exist and are wired end to end.
  Three defects break or distort the loop:
  - the core loop still depends on the farm owning a capable machine/operator:
    a booked drill does **not** satisfy the `plant_field` binding, so a farm
    without a plant-capable machine can never realise its booking (**F-01,
    High**);
  - a drill already fulfilled by `plant_field` can still be cancelled for only
    25% of the locked cost while the stand and seed remain (**F-02, High**);
  - public quote surfaces apply reputation/own-booking adjustments to the
    *rate*, while `bookContractor` locks the unadjusted seeded price, so the
    published quote can disagree with the locked cost and an offer at the
    published quote can be refused (**F-03, High**).
- **Economic result: not probed.** Source arithmetic proves the capacity and
  rate mechanics only; neither the 2800¢/acre base nor one seed establishes
  profitability for this service.

Evidence class: every claim below is `source-verified` against the current tree
unless explicitly labelled otherwise; no `runtime-probed` or
`committed-artifact` claim is made.

## Stage verdicts

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID and discovery | Fully functional (source-verified) |
| 2 | What it does vs what it only records | Partially functional — enabling path blocked without an owned plant-capable machine (F-01) |
| 3 | Seasonal capacity windows | Partially functional — capacity scan ignores the soil-temperature/planting window (F-05, F-07) |
| 4 | Booking, lead time and capacity | Partially functional — 8-week horizon, multi-week gate mismatch (F-07, F-08) |
| 5 | Pricing, rate curve and reputation | Partially functional — published quote ≠ locked rate (F-03) |
| 6 | Quality of service and enabling gates | Partially functional (F-01, F-06, F-12, F-13) |
| 7 | Cancellation, penalties and failure modes | Partially functional — fulfilled drill can still be cancelled (F-02, F-14) |
| 8 | Interaction with fields, machines and staff | Partially functional (F-01, F-13) |
| 9 | Settlement, ledger and NAV | Fully functional (source-verified) |
| 10 | Standing and reputation | Partially functional — readout drift (F-04, F-03) |
| 11 | Observation and the next enabling tool | Partially functional (F-04, F-06, F-09, F-10) |
| 12 | Profit, invariants and repeatability | Not verifiable (no fixed-seed run); guard paths source-verified |

## Findings at a glance

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | A booked drill never substitutes for an owned plant-capable machine/operator; `plant_field` returns `NO_CAPABLE_EQUIPMENT` without one. |
| F-02 | High | A drill already fulfilled by `plant_field` can still be cancelled for 25%; the stand and seed remain. |
| F-03 | High | Published quote rates use reputation/own-booking-adjusted capacity; `bookContractor` locks the raw seeded rate, so quote ≠ charge. |
| F-04 | Medium | Observation/shared-market capacity strips omit NPC arena share + immediate-hire markers, and `get_shared_market` publishes two different figures. |
| F-05 | Medium | `nextWeekWithCapacity*` and `nextAvailableWeek` check capacity only, not the crop's soil-temperature/planting window. |
| F-06 | Medium | `buildObservation` does not publish seed availability for the booked crop. |
| F-07 | Low | Booking horizon is 8 weeks (current..+7), not the 9-week scan named in the prompt. |
| F-08 | Low | Multi-week window pre-check and `bookContractor` disagree on the first-week crew-days required. |
| F-09 | Low | Next-year/late-season drill bookings are quoted against the wrong week/year in observation and shared market. |
| F-10 | Low | `cancel_contractor_booking` accepts `id` in the handler but the provider schema omits it. |
| F-11 | Low | `CONTRACTOR_SERVICES` is module-local and carries ids only; labels live in `CONTRACTOR_SERVICE_LABELS`. |
| F-12 | Low | Written seed terms (`seedUnit`, omitted `seedUnits`) are only partially enforced by `contractorBookingForPlanting`. |
| F-13 | Low | The `drill` service has no agronomic distinction from `plant`; both run the same `plant_field`/row-planter path. |
| F-14 | Low | `cancel_contractor_booking` is external-labour-gated; a live booking cannot be cancelled if the flag is later disabled. |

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
  run. `prior/` and `probes/` were left untouched (neither exists here).

