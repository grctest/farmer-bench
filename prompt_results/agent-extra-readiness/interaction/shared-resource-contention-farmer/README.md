# Shared-resource contention farmer - audit index

Prompt: `prompts/extra-prompts/interaction/06-shared-resource-contention-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: contractor bookings across enterprises respect a shared weekly crew-day
pool and consistent cancellation penalties.

Source-only audit. No app, dispatcher probe, model provider or test suite was
run; runtime claims are marked **not re-probed**.

## Verdict

**PASS on the core pool bound, with findings.** `bookContractor` is a pure
allocator that rejects a request larger than the remaining physical pool
(`src/farmbench/engine/contractor-capacity.ts:354-431`), and the live
`hire_contractor` path feeds it the week's accumulated drawdown from persisted
bookings plus the seeded NPC share (`src/farmbench/tools/registry/machinery/hire-contractor.ts:108-146`,
`:544-554`). One cancellation rule (25% of locked cost) is used by the cancel
tool and the lapse path (`src/farmbench/tools/registry/machinery.ts:1994-2055`;
`src/farmbench/engine/coop-system.ts:582-590`). Two real gaps remain: the
booking-row readout prices a single booking against year-0 seeds and ignores
`dueYearIndex` (`src/farmbench/engine/observe-views.ts:4749-4785`, `:4815-4821`),
and the drawdown context filters bookings by the session clock year rather than
the quoted year, so future-year bookings are invisible to each other
(`hire-contractor.ts:108-131` vs `:489-493`).

Severity counts: 0 high, 2 medium, 2 low (see `findings-and-fixes.md`).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | ready with caveats |
| 2 | Pool baseline | [02-pool-baseline.md](02-pool-baseline.md) | ready |
| 3 | Context feed | [03-context-feed.md](03-context-feed.md) | partial |
| 4 | First booking | [04-first-booking.md](04-first-booking.md) | ready |
| 5 | Repeated bookings | [05-repeated-bookings.md](05-repeated-bookings.md) | ready |
| 6 | Cross-week booking | [06-cross-week-booking.md](06-cross-week-booking.md) | partial |
| 7 | Cancellation consistency | [07-cancellation-consistency.md](07-cancellation-consistency.md) | ready with caveats |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial / not re-probed |

Ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Design sources

- `lat.md/machinery-labor.md#Contractor capacity`
- `lat.md/scheduler.md#Capacity`
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
  (read as background; the contractor pool is not part of specialty-contract settlement)

## Key source files

- `src/farmbench/engine/contractor-capacity.ts`
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/observe-views.ts`

## Fixed setup for any future runtime probe

`--seed 1`, forced ruleset `realism_v1`, canonical opening `standard`, 365 days
(1,460 ticks). Not executed in this audit.
