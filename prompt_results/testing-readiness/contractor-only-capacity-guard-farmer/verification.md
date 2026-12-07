# Verification (contractor-only capacity-guard)

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** - no dispatcher probe was
authorized for this audit. No model provider was invoked.

## What verified (source-verified)

- `hire_contractor`, `get_contractor_rate`, `get_contractor_market`,
  `cancel_contractor_booking` are registered and reachable.
- `bookContractor` reserves crew-days against the seeded pool, caps
  reputation-adjusted capacity at physically free crew-days, and returns
  `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek`.
- Over-market offers are ignored; the published quote is charged.
- Non-overlapping windows are enforced per field/service.
- Cancellation charges 25% once, removes the booking (freeing capacity) and
  docks contractor standing by 3; honoured work adds 2.
- Immediate harvest/spray/till/tiling apply real field effects through the
  same completion handlers as owned work; baling/hauling/trucking are
  recorded-only by design.
- Night settlement charges due bookings, defers immature harvest/spray, and
  expires stale/unaffordable bookings with forfeiture.

## What did not verify

- Scheduler capacity reflecting contractor crew-days (it does not -
  F-09-01).
- Immediate-hire capacity drawdown persistence (it does not - F-09-02).
- Season profitability of a contractor-only strategy (needs a runtime probe).
- Fertilize/irrigate/weed/mulch/roll/stone-pick without owned machinery
  (F-09-03).

## rg / grep queries used

- `bookContractor|hire_contractor|cancel_contractor_booking|get_contractor_rate|contractorBooking`
  over `src/farmbench` (`*.ts`).
- `contractor` in `src/farmbench/tools/registry/machinery.ts`.
- `contractor|crewHint|get_action_capacity` in
  `src/farmbench/engine/observe-views.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings and matrix gates |
| committed-artifact | none |
| runtime-probed | none (not re-probed) |
| historical | none |

## Files read

`lat.md/machinery-labor.md`, `lat.md/scheduler.md`,
`lat.md/community-welfare.md`;
`src/farmbench/engine/contractor-capacity.ts`,
`src/farmbench/engine/scheduler/capacity.ts`,
`src/farmbench/engine/scheduler/index.ts`,
`src/farmbench/engine/coop-system.ts`,
`src/farmbench/tools/registry/machinery.ts`,
`src/farmbench/tools/registry/machinery/hire-contractor.ts`,
`src/farmbench/tools/registry/markets.ts`,
`src/farmbench/engine/labour-management.ts`.
