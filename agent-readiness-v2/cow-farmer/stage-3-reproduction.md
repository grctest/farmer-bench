# Stage 3 — Reproduction

## Intended behavior (design docs)

`lat.md/livestock-systems.md#Genetics and breeding` documents `BREEDING_WINDOWS`, gestation, inbreeding limits and selection goals; `#Advanced reproduction` says `schedule_sync_protocol`, `transfer_embryo` and `get_advanced_reproduction_status` extend `breed` with timed AI and embryo transfer resolved at Night. `#Preventive herd health` adds vet and pregnancy-check actions. `lat.md/livestock.md#Dairy and processing` promises a 305-day lactation with a 60-day dry-off; `lat.md/livestock-systems.md#Nutrition and growth` documents `give_colostrum` inside `COLOSTRUM_WINDOW_DAYS`. `lat.md/nutrient-herd-detail.md#Cohort and animal limits` covers the 400-record genetics cap.

## What works now

- `manage_livestock { action:'breed' }` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:200-500`) validates species via `breedingSpeciesForHerd`, checks rebreeding wait (`:243-262`) and the 450-day age / 2.5 condition floors (`:264-318`), supports natural service or a seeded AI conception (`:320-447`), and writes `breeding.status = 'bred'` plus a scheduled item.
- Gestation advances nightly through `advanceHerdGestation` (`src/farmbench/engine/livestock-tick.ts:261`, `:897`), and calving adds head, records a birth and appends a movement (`:917-934`).
- `schedule_sync_protocol` / `transfer_embryo` are registered (`registry/advanced-reproduction.ts:21,49`), paid, and resolved at Night by `engine/advanced-reproduction.ts#advanceReproductionNight`; on conception they write breeding state so ordinary gestation takes over.
- `pregnancy_check` returns `daysBred`, `gestationDays` and `dueInDays` (`registry-livestock-husbandry.ts:556-589`); pregnancy/vet fee cash now derives from the freshly posted ledger (F1 short fix, `implementation-status.md` F1).
- `GENETICS_LEDGER_CAP = 400` (`src/farmbench/engine/livestock-cohorts.ts:75,834`) prevents large-herd ledger crashes (v1 CF-7 fixed).

## What is broken / missing now

1. **Purchased cattle cannot calve inside 365 days.** `buyLivestock` sets no age (`registry-livestock-sales.ts:733-746`); `daysSinceBirth` increments 4x/day (`livestock-tick.ts:322,884`) while `lactationDay` advances 1x (`:339-340`); cow needs 450 days + 283 gestation (`livestock-breeding.ts:38`). Seed-1 probe: `breed` at day 3 -> `REBREEDING_TOO_SOON { daysSinceBirth:4, voluntaryWaitDays:60 }`; at day 365 `daysSinceBirth=1452`, no calving. (F3)
2. **`parturition` is a dead scheduled item.** `breed` sets `dueDay = day + gestationDays` with a default of 150 (`registry-livestock-husbandry.ts:221,448-457`), while real calving uses 283; the string `parturition` appears nowhere else in `src/`. (F3)
3. **Colostrum is a hard dead end.** `recordHerdBirth` accepts `reserveL` (`livestock-nutrition.ts:289-303`) but the only live caller passes two arguments (`livestock-tick.ts:918`), so `reserveL` stays 0 and `giveColostrum` (`:306-369`) can only report "no colostrum reserve available". (F3)
4. **`feedlot` excluded from sync/ET.** `advanced-reproduction.ts#breedable()` covers dairy/beef cows and small ruminants but not `feedlot`, which `breed` accepts. (F3 residual)
5. **Dead duplicate code.** `advanceGestation` is documented as uncalled (`livestock-breeding.ts:3,62`); `replacementRate` (`livestock-genetics.ts:251`) has no callers; genetics selection tools are advisory only. (F21)
6. **Pregnancy check and diagnostics are record/charge only** — they do not change fertility or health state.

## Exact fixes

- Add `ageDays`/`daysSinceBirth` and optional `bred`/`daysBred` to `buyLivestock` so mature or already-bred cows can be purchased.
- Move the age increment under the Night-only branch in `livestock-tick.ts` (`:322`) so it advances once per day.
- Default `gestationDays` to `BREEDING_WINDOWS[expected].gestationDays` (`registry-livestock-husbandry.ts:221`), store `calvingDate` on `herd.breeding`, and consume or delete the `parturition` item so the due date has one source of truth.
- Pass a per-species colostrum reserve from the calving path (`livestock-tick.ts:918`) or add a `store_colostrum` action; publish `colostrum.reserveL` in `get_herd_status`.
- Map `feedlot -> 'cow'` in `advanced-reproduction.ts#breedable()`; wire or delete `advanceGestation` and `replacementRate`.
