# Stage 3 — Night writer

## Question

Does the Night tick apply the loss once and regrade the lot, rather than emitting a `ROOT_FROST_EXPOSURE` notice alone?

## What the code does

- `src/farmbench/engine/agronomy.ts:1313-1317` — the tick reads
  `const frost = isEventActive(state.events, 'frost', context.completedClock.ticks);`
- `src/farmbench/engine/agronomy.ts:2409-2414` — the Night close of the Agronomy slot calls
  `applyRootFrostExposure(inventory, { tMinC: weather.tMinC, active: frost, clock })`.
- `src/farmbench/engine/crop-quality.ts:505-574` — when active and `tMinC < 0`:
  - `keep = 1 - lossPct`;
  - `quantity` and `valueCents` are shrunk by `keep` (safe-integer guarded);
  - `graded` via `regradedRootGrade(lot.grade, previousLoss + lossPct)` (thresholds 0.10 → one step, 0.20 → two steps on the `US No. 1 / US No. 2 / US No. 3 / sample` ladder);
  - `storageLossPct` is raised;
  - one `ROOT_FROST_EXPOSURE` notice is pushed with id `NOTICE-ROOT-FROST-${yearIndex}-${day}-${lotId}`.
- The `frost` event definition lives in `src/farmbench/catalog/data/events/events.json:14`
  (`annual_probability: 0.18`, `duration_ticks: 4`) and is rolled in
  `src/farmbench/engine/events.ts:774-812` once per tick:
  `uniform(seed, 'events', day, rngPhaseCoordinate(0, phase, 'event', 'frost'), 0) < 1 - (1 - 0.18)^(1/1460)`.

## Runtime probe (seed 1)

Probe day 276 has `tMinC = -6.8 °C`.

1. **No `frost` event active** (`night-without-frost-event`):

   ```
   beforeQuantity 1000 -> afterQuantity 1000
   beforeStorageLossPct 0 -> afterStorageLossPct 0
   noticeCount 0
   ```

2. **Active `frost` event injected for the Night tick** (`night-with-frost-event`):

   ```
   quantity 1000 -> 966          (lossPct = 0.034 = 0.005 * 6.8)
   valueCents 1,200,000 -> 1,159,200
   storageLossPct 0 -> 0.034
   grade 'US No. 1' -> 'US No. 1'
   notice NOTICE-ROOT-FROST-0-276-L-PROBE-POTATO
     "potato lot L-PROBE-POTATO lost 3.4% to -6.8C frost exposure; re-clamp or sell before further loss"
     enablingTool: configure_root_store
   ```

   The notice is published in the next `get_observation` `notices` slice.

3. **Repeated frost nights** (`repeated-frost-nights-grade-ladder`, one protected-flag-free lot, `storedDay`
   pinned each night so only the frost haircut moves the loss):

   | day | `tMinC` | qty | storageLossPct | grade |
   |---|---|---|---|---|
   | 276 | −6.8 | 966 | 0.034 | US No. 1 |
   | 277 | −5.7 | 938 | 0.0625 | US No. 1 |
   | 278 | −6.7 | 907 | 0.096 | US No. 1 |
   | 279 | −7.3 | 874 | 0.1325 | US No. 2 |
   | 280 | −6.1 | 847 | 0.163 | US No. 3 |

   So the write path does mutate quantity/value, does step the grade ladder at 0.10 / 0.20, and does apply
   once per night (the single-night shrink is exactly 3.4%, not 6.8%).

4. **Frost-event reachability** (`frost-event-coverage`):

   - seed 1: 131 sub-zero nights, **0** with an active `frost` event;
   - the same replay for seeds 1, 2, 3 in year 0: **0, 0, 0** triggers;
   - seeds 1..30 in year 0: only 3 seeds ever roll a `frost` event (3 triggers total).

## Verdict

**Broken trigger / working writer.** When an active `frost` event exists the Night writer is complete and
correct: it shrinks the lot once, regrades it, persists `storageLossPct`, and emits one actionable notice.

However, the loss is gated on the seeded `frost` **event**, not on the night's own sub-zero `tMinC`. Because
the event fires at only ~18%/year and did not fire on any of seeds 1, 2 or 3, the storage frost mechanic is
**unreachable in a normal published-seed season** — a −6.8 °C night leaves a 1,000 cwt unprotected potato lot
completely untouched. That is the single most important defect for this lens: the docs and the prompt both
describe "sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root lots in
storage".

## Fix

- `src/farmbench/engine/agronomy.ts:2409`: make the storage loss temperature-driven, independent of the field
  frost event, e.g.
  `active: weather.tMinC < 0 || frost` (keep the event for the standing-crop kill gates at
  `agronomy.ts:1313` and `crop-kill-gates.ts:205`).
- Add a regression test in `tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts` (or a new
  `tests/unit/engine/root-cellar-frost.test.ts`) that runs one Night tick on a sub-zero day with **no**
  `frost` event and asserts `applyRootFrostExposure` shrinks the lot and sets `storageLossPct`. The current
  tests only call `applyRootFrostExposure` directly with `active: true`, so the gate is untested.
- `lat.md/crop-operations.md` (Quality grading) already says "charges 0.5% per sub-zero degree"; once the gate
  is fixed the doc becomes true. `lat.md/environmental-systems.md` should carry the same statement.

