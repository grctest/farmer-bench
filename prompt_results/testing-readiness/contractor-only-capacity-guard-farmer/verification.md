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

## Enhancement pass

Re-verified against current source under the same fixed setup (seed 42,
current ruleset, "standard diversified farm", 365 days). No runtime was run.

- `CONTRACTOR_SERVICE_IDS` is `contractor-capacity.ts:32-42` (nine services)
  and `hire-contractor.ts:222-239` accepts exactly those; no fertilize,
  irrigate, weed, mulch, roll or stone-pick service exists (F-09-03).
- `bookContractor` is `contractor-capacity.ts:354-431`: it caps the
  reputation-adjusted figure at the physically free crew-days (`:385-395`),
  never reads `options.acres` (F-09-05), and returns
  `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek` (`:413-430`).
- `applyContractorBookings` (`:479-491`) is pure - it returns a remaining
  percentage and posts nothing (F-09-06); the doc at
  `lat.md/machinery-labor.md:77` still says it "posts the bookings".
- Immediate hire calls `bookContractor` (`hire-contractor.ts:701-710`) and
  writes only a completed work order plus the ledger posting
  (`:1085-1150`); no booking is persisted (F-09-02). `bookedCrewDaysForWeek`
  (`:105-132`) reads `state.scheduled` only. `custom-job-market.ts:158-165`
  has the same missing-context call.
- Harvest applies `applyCropWorkOrderCompletion` only when
  `context.catalog.crops` exists (`hire-contractor.ts:851-980`) but charges and
  records the order regardless (`:1085-1150`) (F-09-04).
- Capacity inputs remain hands plus owned fleet (`capacity.ts:326-389`); a
  zero-machine farm gets `base.machines = 1` (`:374-377`), so the readout is
  not zero slots as F-09-01 said (corrected).
- Cancellation posts 25% once and docks standing 3 (`coop-system.ts:578-636`);
  an unaffordable Night-expiry forfeiture posts nothing (`:587-602`,
  `:987-1011`) - NEW-01.

What could not be verified: season profitability of a contractor-only strategy
and any runtime quote/slot counts (no dispatcher probe authorized). Queries
used: `bookContractor|hire_contractor|cancel_contractor_booking|get_contractor_rate|contractorBooking`,
`capacityResourcesForState`, `capacityTruthView`, `customJobFieldEffect`,
`settleBookingForfeiture`, `CONTRACTOR_SERVICE_IDS`. Evidence classes:
source-verified only; runtime not re-probed.
