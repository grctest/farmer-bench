# Verification - bloom calendar

Source-only verification of each symbol the prompt names. No app, dispatcher or
provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` | Loaded and used | Defined 343-372; re-exported by `bees.ts` 2-7; consumed by `apiaryBloomActive` 690-696, `observe-views.ts` 3814, `registry-apiary-contracts.ts` 12/203 |
| `bees.ts#apiaryBloomActive` | Used, wrong basis | 688-697; flat 30-day mapping 691-692; consumers 856, 1284, 1502, `observe-views.ts` 603/3751/3802, `foundation.ts` 770, `registry-livestock-bees-actions.ts` 1597 |
| `apiary-quality.ts#bloomBonusForField` | Reaches honey gain | 850-894; called from `bees.ts` 1265-1281 and 1200-1209; multiplier applied 1282-1284 |
| `apiary-quality.ts#BLOOM_CROPS` | Reachable but inconsistent | 824-831; all six ids exist in `catalog/schemas.ts#CROP_IDS` (43-61); disagrees with `CROP_POLLINATION` (`bees.ts` 636-657) |
| `apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS` | Live but narrow | 842; window check 860-871; observation `observe-views.ts` 590-608; only forage/pasture cuts stamp the date (`forage.ts` 548-549, `field-work.ts` 1664-1669) |
| `apiary.json` nectar season fields | Live, provisional | 14-16 read by `bees.ts` 1070-1074, 1093-1095; provenance `estimate`/`low` (32); disagrees with bloom calendar |
| `observe.ts#buildObservation` bloom/nectar surface | Present | Apiary blocks `observe-views.ts` 3683-3830 (`inBloom` 3751, `bloomCalendar` 3814-3827); alerts merged 4414 |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts bloom/forage keys (`blooming`, `tMaxC`, `tMinC`, `windMs`, `precipMm`, `distanceToBloomKm`, `waterDistanceKm`, `shadePct`, `windbreak`, `siteKind`, `standId`); storage/withdrawal keys are ignored and echoed where not authoritative |

## Cross-checks performed

- `BLOOM_CROPS` ids all belong to `CROP_IDS`.
- `FORAGE_CUT_NECTAR_WINDOW_DAYS` has three consumers and one value.
- Harvest capacity, once-per-day and evening gates are enforced in
  `registry-apiary-harvest.ts`.
- No fixed-seed 365-day driver was run; profit is not measured.
