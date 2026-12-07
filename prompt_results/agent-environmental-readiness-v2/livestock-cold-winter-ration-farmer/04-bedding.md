# Stage 4 — Bedding

Do `WINTER_BEDDING_MULTIPLIER`, bedding consumption and allocation actually mutate state?

## What works

- `WINTER_BEDDING_MULTIPLIER = 1.5` (`src/farmbench/engine/grazing.ts:128`) multiplies `dailyBeddingKg(1)` whenever winter is active (`grazing.ts:580-581`).
- Bedding need is aggregated across herds and drawn from `straw-bedding` inventory, with a shortfall notice when supply runs out (`src/farmbench/engine/livestock.ts:409-470`, notice at `:500-510`).
- Stale bedding in freezing weather costs health and output for bedding-sensitive species through `winterBeddingShortfall` (`src/farmbench/engine/livestock-husbandry.ts:807-828`), applied at `:595-604`.
- Bedding staleness also feeds the care/mastitis path (`src/farmbench/engine/care.ts:461-467`).

## What is broken or missing

- **Inconsistent dry window.** `observe-alerts.ts:1639-1641` treats bedding as dry only within 2 days (`clock.day - beddingDay <= 2`), while `beddingDryFor`, `winterBeddingShortfall`, `observe-views.ts:2603-2606` and `care.ts` all use `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:704`, `:786-791`). The alert can call bedding wet while the husbandry read calls it dry, or vice versa.
- **Year-boundary arithmetic.** `observe-views.ts:2601-2602` and `observe-alerts.ts:1639-1641` compute `clock.day - beddingDay` without the year index, so bedding refreshed in December reads as a large/negative age in January. `beddingAgeDays` (`livestock-husbandry.ts:795-804`) uses `clockOrdinal` correctly; the observation paths do not.
- **Never-bedded herds escape the shortfall.** `winterBeddingShortfall` requires `beddingAgeDays !== null` (`livestock-husbandry.ts:819`); a herd that has never been bedded gets no penalty, even though "no bedding" is the worst case.
- Bedding is drawn at herd level from a shared inventory; there is no per-cohort allocation, so newborn pens can be starved by adult draw.

## Evidence

- `src/farmbench/engine/grazing.ts:128`, `:580`
- `src/farmbench/engine/livestock.ts:409`
- `src/farmbench/engine/livestock-husbandry.ts:704`, `:786`, `:807`
- `src/farmbench/engine/observe-views.ts:2600`
- `src/farmbench/engine/observe-alerts.ts:1639`
