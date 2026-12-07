# Stage 3 — Calendar windows

Are nectar-season and bloom windows real, visible, and date-bounded?

Verdict: **Partially functional.** Windows are real and consulted, but the month→day conversion is approximate. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `bloomCalendar` in `get_apiary_quality` (`src/farmbench/engine/observe-views.ts:2820-2831`). |
| Registration/availability | Reachable | Same apiary view path. |
| Handler | Live | `apiaryBloomActive` (`src/farmbench/engine/bees.ts:678-687`). |
| Engine mutation | Live | Consumed in nectar flow (`src/farmbench/engine/bees.ts:1189`), winter/storage (`:1407`), contracts (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:213`). |
| Scheduler/Night caller | Live | Nightly `createApiarySystem`. |
| Persisted state/invariants | N/A | Derived from constant. |
| Observation/alert | Live | Alert at `src/farmbench/engine/bees.ts:846-853`. |
| Ledger/NAV | Indirect | Through honey output. |

## Per-stage trace

- Source windows: `APIARY_BLOOM_CALENDAR` entries in `src/farmbench/engine/calibrated-livestock.ts:343-372` (dandelion Apr 15–May 20; white/alsike clover Jun 1–Jul 15; sweetclover/alfalfa Jun 20–Aug 10; goldenrod/aster Aug 25–Oct 15).
- `apiaryBloomActive(day)` (`src/farmbench/engine/bees.ts:678-687`) converts each bound with `(month - 1) * 30 + day` and tests membership.
- Nectar season start/end come from the catalog (`src/farmbench/catalog/data/apiary/apiary.json:14-15`, days 60–240) and are read at `src/farmbench/engine/bees.ts:976-1000`; the season length drives `winterPhaseCount` at `:979`.
- `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`src/farmbench/engine/apiary-quality.ts:842`) bounds the post-cut blackout.

## Gaps

- Flat 30-day months: the clock day is a true day-of-year (1..365), but month bounds are multiplied by 30. By autumn the window is shifted several days earlier than the real calendar (e.g. Oct 15 maps to ordinal 285 while the true day-of-year is 288). This affects `apiaryBloomActive`, the observation `bloomCalendar`, and the active flag in `src/farmbench/engine/observe-views.ts:2821-2829`. See [F33-01](findings-and-fixes.md).
- The bloom calendar and the catalog nectar season are independent authorities; nothing cross-checks that the bloom windows lie inside days 60–240.
