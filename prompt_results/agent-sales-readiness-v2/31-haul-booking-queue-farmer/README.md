# 31 - Haul booking queue farmer

Sales/valuation audit of the haul-booking lens: **5,000-bushel daily slots, freight and queue wait, with missed windows hitting standing**, across a 365-day four-phase season.

## Overall verdict

**Functional with material defects** - source-verified; no runtime probe was run in this batch.

- The booking and haul chain is real and dispatched: `schedule_delivery` books a dated slot and mirrors it into the shared arena, `haul_load` requires a same-day booking covering the load, activates a truck work order, charges freight and consumes the booking, haul completion moves the grain into elevator storage, and Night misses post cash and standing (`src/farmbench/tools/registry/logistics.ts:1303-1410`, `:952-1302`; `src/farmbench/engine/crop-haul.ts:471-718`; `src/farmbench/engine/market-system.ts:1026-1134`).
- The defects are in readout agreement, queue economics and standing keys: three different "remaining capacity" numbers disagree, the queue wait never becomes a charge, and the miss marker is cleared in the same pass that writes it.
- Totals: **0 High, 6 Medium, 4 Low, 0 Critical**. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage (prompt section 3) | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Daily cap | [stage-02-daily-cap.md](stage-02-daily-cap.md) |
| 3 Destination ranking | [stage-03-destination-ranking.md](stage-03-destination-ranking.md) |
| 4 Queue | [stage-04-queue.md](stage-04-queue.md) |
| 5 Booking | [stage-05-booking.md](stage-05-booking.md) |
| 6 Missed windows | [stage-06-missed-windows.md](stage-06-missed-windows.md) |
| 7 Standing | [stage-07-standing.md](stage-07-standing.md) |
| 8 Settlement and evidence | [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes and regression scenarios.
- [verification.md](verification.md) - evidence classes, checked-in artifacts and batch limitations.

## Fixed evidence setup

The prompt asks for a fixed seed (for example `--seed 1`) and a dispatcher probe. This batch's rules forbid running the app, dispatcher probes, the full test suite or a live model provider, so **no probe was run and no runtime result is claimed**. Every finding is source-verified (file/symbol plus live-caller chain) or cites a checked-in artifact. Seed 1 is the intended reproduction seed: the 365-day reference baseline is committed with `scenarioSeed: 1` (`docs/reference/scripted-year-baseline.json`). See [verification.md](verification.md).
