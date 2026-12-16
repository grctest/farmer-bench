# Stage 1 - Orientation

## What works (source-verified)

- The forecast tool publishes 1-7 day rain and tMax bands; the processor pickup schedule is persisted on `state.scheduled` as `kind: 'processing'` items with due day/year, product and amount, and is readable through the herd status and markets/scheduler reads.
- `get_herd_status` publishes `processorPickupRisk` (`low`/`medium`/`high`) and `processorPickupDue` for the next pickup (`foundation.ts` lines 326-355, 675-676).
- Channel terms and buyer standing are visible through the market desk and `get_buyer_standing`-style reads.

## Gaps for an agent

- The pickup risk is computed from one future day only and is a coarse band; no probability or expected penalty is shown (Low).
- There is no action to reschedule or cancel a booked pickup (see stage 3) (Medium).

## Verdict

**Exposed and functional** for schedule and risk.
