# Elevator-matrix farmer audit

Narrow strategy: harvest-delivery optimizer (rank haul destinations, book slots, manage grade/moisture dockage, maximise delivered price). Source-only audit; runtime not re-probed.

## Fixed evidence setup

| Field | Value |
|---|---|
| seed | 42 |
| rulesetId | current repo ruleset |
| opening scenario | standard diversified farm |
| horizon | 365 days |
| runtime | not re-probed |

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged by the enhancement pass).

- Technical support: the logistics tech tree is exposed and wired. `get_elevator_matrix` is a real read tool that ranks destinations with net revenue, per-buyer remaining capacity, queue wait/idle cost and settlement dockage lines (`src/farmbench/tools/registry/logistics.ts:796-930`); `schedule_delivery`, `haul_load` and `settle_elevator` are registered (`logistics.ts:1262`, `:939`, `:1370`); `sell_spot` is registered (`markets-tool-sell-spot.ts:126`); delivery-window misses run at Night (`market-system.ts:439`). The prior lead V30-02 ("no public ranking/summary tool exposes the elevator matrix") is **not reproducible** in current source.
- Economic viability: **Not verifiable** without a fixed-seed run.

## Enhancement pass

Re-verified against current source (no runtime probe). P30-01 confirmed (`logistics.ts:847-851`); P30-02 confirmed (the four named `lat.md/` docs are still absent); prior lead V30-02 invalidated (the matrix tool exists); V30-01 still resolved. One new Low finding (NEW-01: caller `moisturePct` silently ignored when the lot carries moisture).

Counts: 2 confirmed / 0 corrected / 1 invalidated (prior lead) / 1 new.

## Index

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Destination ranking | [stage-2-destination-ranking.md](stage-2-destination-ranking.md) | Partially functional (source) |
| 3 Slot booking | [stage-3-slot-booking.md](stage-3-slot-booking.md) | Fully functional (source) |
| 4 Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Fully functional (source) |
| 5 Reputation | [stage-5-reputation.md](stage-5-reputation.md) | Fully functional (source) |
| 6 Missed windows | [stage-6-missed-windows.md](stage-6-missed-windows.md) | Fully functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economic) |

Counts: Critical 0, High 0, Medium 1, Low 2 (1 new). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
