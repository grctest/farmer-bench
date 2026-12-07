# Stage 2: Tick base

Does `TICKS_PER_CROP_YEAR` equal 1460, and is it the value the engine actually steps by?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Re-exported through `public/core.ts` and `runner/limits.ts` |
| Reachable | Yes | Imported by events, crop-operations, input-market, work-order tools |
| Executed | Yes | `advancePhase` increments `ticks` by one per phase |
| Effective | Yes | 1460 = 365 × 4 matches 4 phase commits/day |
| Observable | Yes | `clock.ticks` in observation |
| Settled | Yes | Tick is persisted in `FarmState.clock` |
| Repeatable | Yes | Pure integer arithmetic |

## Trace

- Constant: `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`,
  `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY`
  (`src/farmbench/core/calendar.ts:12,21,30`).
- Stepping authority: `advancePhase` computes `const ticks = clock.ticks + 1;` and returns it on
  every branch, including the year rollover (`src/farmbench/engine/clock.ts:118-130`).
- Inverse: `clockAtTick` recovers `yearIndex`, `day`, `phase` by division and modulo
  (`clock.ts:82-97`).
- Live consumers: `src/farmbench/engine/events.ts:275,507,775` (annual→per-tick probability),
  `src/farmbench/tools/work-order-planning.ts:54,64`,
  `src/farmbench/engine/input-market.ts:996,1040`,
  `src/farmbench/engine/scheduler` year-start comparisons.
- Source symbol: `TICKS_PER_CROP_YEAR` (`calendar.ts:30`), `advancePhase` (`clock.ts:100`).
- Evidence class: source-verified (arithmetic).

## Verdict

Functional. 1460 is the actual product of the stepped clock (one tick per phase end), and it is
the constant other systems use for annual↔per-tick conversion. See LOW finding F01-3 for the
duplicate phase-count mirror.
