# Stage 7 — Cancellation consistency

Is the same penalty rate applied to every enterprise's cancelled booking?

## Intent (docs)

`lat.md/machinery-labor.md#...`: `CONTRACTOR_CANCELLATION_PCT = 0.25`, forfeited on a locked booking cancelled before use; `lat.md/compliance-trade.md`: commitments and penalties enforced consistently.

## Source-verified

- `engine/contractor-capacity.ts#cancellationPenaltyCents:440-451` = `round(rateCents * crewDays * CONTRACTOR_CANCELLATION_PCT)`; `CONTRACTOR_CANCELLATION_PCT:102 = 0.25`. **[source-verified]**
- `engine/coop-system.ts#settleBookingForfeiture:501-535` applies the same rate via `contractorBookingCancellationCents` and documents that an unaffordable forfeiture still costs standing but never posts negative cash. **[source-verified]**
- `tools/registry/machinery.ts#cancel_contractor_booking:3118-3129` returns `INSUFFICIENT_FUNDS` **before** calling `settleBookingForfeiture` when `penaltyCents > cashCents`. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`cancellationPenaltyCents(10000, 4) → 10000` with `CONTRACTOR_CANCELLATION_PCT = 0.25`: the rate is uniform at the engine level. The tool-level early return makes the standing-only branch unreachable (F2).
