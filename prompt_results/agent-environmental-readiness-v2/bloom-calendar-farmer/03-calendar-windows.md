# Stage 3 - Calendar windows: nectar season and cut window

Verdict: **PARTIAL**. Both windows are real constants with live consumers, but
they are expressed in two different day bases and disagree over most of the
year.

## Authorities found

| Window | Value | Consumers |
| --- | --- | --- |
| Catalog nectar season | `nectar_season_start_day: 60`, `nectar_season_end_day: 240` (`catalog/data/apiary/apiary.json` 14-15) | nectar flow gate, winter-ration split, feed assessment, contract offers (`bees.ts` 1070-1074, 1093-1095, 1307-1318, 1445-1469; `bees-winter-storage.ts` 56-58; `registry-apiary-contracts.ts` 136-143) |
| Bloom calendar | dandelion 4/15-5/20, clover 6/1-7/15, sweetclover/alfalfa 6/20-8/10, goldenrod/aster 8/25-10/15 (`calibrated-livestock.ts` 343-372) | wildflower gap factor, bloom alert, storage purity, contract risk label (`bees.ts` 856-863, 1282-1284, 1502; `registry-apiary-contracts.ts` 203) |
| Forage cut nectar window | `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`apiary-quality.ts` 842) | `bloomBonusForField` 860-871, `fieldNectarWindow` (`observe-views.ts` 590-608), `apiaryObservationProjection` (`apiary-quality.ts` 1196-1199) |

## What is broken for an agent

1. The bloom calendar is converted with flat 30-day months
   (`bees.ts` 691-692), so on the March-start run calendar the union of windows
   lands around run days 105-285 instead of the true 46-229. See F33-01.
2. The catalog season (run days 60-240) and the true bloom union (46-229) do
   not coincide: run days 46-59 are in dandelion bloom while colonies are
   still on winter ration and earn no nectar flow; run days 230-240 pay nectar
   flow after the last bloom window; and the gaps between bloom windows are
   treated as full nectar season by the flow gate. See F33-02.
3. The wildflower gap factor is applied only to seamed colonies
   (`bees.ts` 1260-1286); the `forageIndex` in the tick receives
   `blooming` from the field bonus or `inNectarSeason`, not from
   `apiaryBloomActive`. An unseamed colony never sees a calendar gap. See
   F33-04.
4. The 45-day cut window can run past the catalog nectar season (e.g. a cut on
   run day 230 blacks out to 275, outside the season), so the "blackout" is not
   bounded by the season that pays nectar.

## Fix

- One run-day authority: convert `APIARY_BLOOM_CALENDAR` through
  `runDayFromCalendarDate` and derive the nectar season from it (or document
  the catalog season as the only economic season and stop feeding the
  calendar into ration/storage) (F33-01, F33-02).
