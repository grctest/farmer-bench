# Findings and fixes - bloom calendar

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 1 High, 4 Medium, 2 Low.

---

## F33-01 (High) - Bloom windows converted on flat Jan-based 30-day months, not the March-start run calendar

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#apiaryBloomActive` (688-697, mapping
  at 691-692); duplicated publication in
  `src/farmbench/engine/observe-views.ts` (3814-3827, mapping at 3815-3816).
  Calendar authority: `src/farmbench/core/calendar.ts#CROP_YEAR_MONTHS`
  (31-34), `#calendarDateFromRunDay` (117-128),
  `#runDayFromCalendarDate` (131-151).
- Why: `(month - 1) * 30 + day` assumes a January-based year of 30-day months.
  The crop year starts March 1 with real month lengths, so every window is
  about 59 days late: dandelion 4/15-5/20 maps to run days 105-140 instead of
  46-81. This value drives the wildflower gap factor (`bees.ts` 1284), the
  bloom alert (856-863), storage purity (`bees.ts` 1502;
  `bees-winter-storage.ts` 121-122), the published `bloomCalendar`
  (`observe-views.ts` 3814-3827), the field nectar window
  (`observe-views.ts` 602-604) and the contract risk label
  (`registry-apiary-contracts.ts` 203). An agent planning from the readout
  misses the real dandelion/clover windows and is told mid-July is dandelion.
- Exact fix: in both sites, compute the window start/end with
  `runDayFromCalendarDate(window.startMonth, window.startDay)` and the same
  for the end, and compare against the run day. For the published calendar
  also emit the resolved `startDay`/`endDay` from that conversion.
- Positive regression: on run day 46 (April 15) the dandelion window is active
  and the gap factor is 1; on run day 100 it is inactive.
- Negative regression: outside all converted windows both mappings are
  inactive, so no other day changes.

## F33-02 (Medium) - Two disagreeing nectar-season authorities

- Evidence class: source-verified.
- Location: `src/farmbench/catalog/data/apiary/apiary.json` (14-16) read by
  `src/farmbench/engine/bees.ts#createApiarySystem` (1070-1074, 1093-1095,
  1445-1469) and `src/farmbench/engine/bees-winter-storage.ts`
  (56-58) versus `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`
  (343-372) read by `apiaryBloomActive` (688-697).
- Why: the catalog season (run days 60-240) gates nectar flow, winter ration
  and the spring feed assessment; the bloom calendar (true union 46-229)
  gates the wildflower gap, alerts, storage purity and contract risk. On run
  days 46-59 the calendar says dandelion bloom while colonies are on winter
  ration and earn no nectar; on 230-240 the catalog pays nectar after the last
  goldenrod window; inside the inter-window gaps the flow gate treats the day
  as full season. An agent cannot tell which "nectar season" is true.
- Exact fix: derive one season from the converted bloom calendar and use it for
  ration, flow, feed assessment and offers; or keep the catalog season as the
  single economic authority and stop passing the calendar into storage/ration
  decisions. Document the choice in `lat.md/livestock.md`.
- Positive regression: `inNectarSeason` and `apiaryBloomActive` agree on every
  day; winter ration starts after the last bloom window ends.
- Negative regression: if the catalog season stays authoritative, the calendar
  no longer feeds `bloomActive` into `settleApiaryWinterAndStorage`, so no
  double gating.

## F33-03 (Medium) - Mowing blackout is only stamped by forage/pasture cuts

- Evidence class: source-verified.
- Location: writers `src/farmbench/engine/forage.ts` (548-549) and
  `src/farmbench/tools/registry/field-work.ts` (1664-1669); readers
  `src/farmbench/engine/bees.ts` (1273-1284),
  `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` (860-871) and
  `#apiaryObservationProjection` (1185-1215);
  `src/farmbench/engine/observe-views.ts#fieldNectarWindow` (585-626).
- Why: `lastForageCutDay`/`lastForageCutYearIndex` are written only by a cut
  through `manage_forage`/`beginForageCut` and the `manage_pasture` cut.
  Harvesting a blooming cash crop, terminating a blooming cover crop, or any
  other mowing/biomass removal leaves the bloom bonus at 1.25 for the rest of
  the bloom stage, even though the flowers are gone. The blackout also applies
  only to seamed colonies (see F33-04) and is a 0.3 dearth floor, not zero.
- Exact fix: stamp the cut stamp from the single biomass-removal completion
  point (harvest completion, forage cut, cover termination) instead of two
  bespoke handlers; publish the stamp source in the field nectar readout.
- Positive regression: after terminating a flowering `cover_mix`, the linked
  colony's bloom multiplier is 0.3 for 45 days.
- Negative regression: a bare field with no removal keeps its prior multiplier.

## F33-04 (Medium) - Wildflower calendar and bloom bonus are ignored by unseamed colonies

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#createApiarySystem` (1260-1286);
  `src/farmbench/engine/bees.ts#apiaryPlacementFactor` (180-188);
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`
  (90-292).
- Why: `bloomMultiplier` starts at 1 and is only assigned inside
  `if (seam?.fieldId !== undefined)`. `blooming` for the forage index is
  `inNectarSeason` unless a seam exists. A colony established with the default
  `yard` placement, or placed `near_bloom` without `fieldId`, therefore
  receives the placement factor but no bloom bonus, no wildflower gap and no
  field-bloom forage signal. The bloom calendar only matters if the agent also
  links a field, which the placement description does not make explicit.
- Exact fix: resolve the nearest bloom field (or the placement field) even
  without a seam, or return an explicit `bloomLinkActive: false` and an
  enabling hint in the place/reposition response.
- Positive regression: an unseamed colony next to a flowering bloom crop has
  `bloomMultiplier` 1.25.
- Negative regression: with no bloom field anywhere the multiplier stays 1.

## F33-05 (Medium) - `BLOOM_CROPS` disagrees with `CROP_POLLINATION`

- Evidence class: source-verified.
- Location: `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (824-831)
  versus `src/farmbench/engine/bees.ts` `CROP_POLLINATION` (636-657).
- Why: `BLOOM_CROPS` is canola, sunflower, pumpkin, potato, alfalfa, cover_mix.
  `CROP_POLLINATION` additionally scores soybean, dry_bean, sugar_beet,
  cut_flowers and sunflower_flowers, while potato has no pollination entry.
  A hive beside flowering `cut_flowers` or `sunflower_flowers` gets "field
  between blooms: dearth rations" and no 1.25 bonus, even though those crops
  are explicitly pollination-dependent (`bees.ts` 651-656; `lat.md/flowers.md`).
- Exact fix: publish one per-crop nectar/pollination flag in the crop catalog
  and derive both lists from it; at minimum add `cut_flowers` and
  `sunflower_flowers` to `BLOOM_CROPS` and reconcile `potato`.
- Positive regression: a flowering `cut_flowers` stand yields the 1.25 nectar
  multiplier.
- Negative regression: corn (no nectar flag) still yields the dearth branch.

## F33-06 (Low) - `apiaryObservationProjection` never applies the bloom calendar

- Evidence class: source-verified.
- Location: `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`
  (1148-1264; `bloomActive` at 1210-1211);
  `src/farmbench/tools/livestock/registry-livestock-bees.ts` (190).
- Why: the projection builds `bloomActive = !nectarBlackout && bonus.blooming
  && (input.bloomActive ?? true)`. The `inspect` caller passes no
  `bloomActive`, so the calendar is never consulted, while
  `fieldNectarWindow` (`observe-views.ts` 602-604) and `get_apiary_quality`
  (`foundation.ts` 770) both apply `apiaryBloomActive`. Two readouts of the
  same colony can disagree on bloom.
- Exact fix: pass `bloomActive: apiaryBloomActive(clock.day)` from the
  caller (or compute it inside the projection from the supplied clock).
- Positive regression: on a non-calendar day `inspect` reports
  `bloomActive: false` like the observation.

## F33-07 (Low) - Bloom-derived floral purity is latched on the first tick

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees-winter-storage.ts` (121-122);
  write-back `src/farmbench/engine/bees.ts` (1538); grade consumers
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts` (252-268).
- Why: `honeyFloralPurityPct = entry.honeyFloralPurityPct ?? (blooming ? 92 :
  bloomActive ? 88 : 80)` and the result is persisted every tick. After the
  first tick the stored value is always defined, so later bloom can never
  change the purity; harvest grades then read the latched value. The bloom
  effect on grade is one-shot.
- Exact fix: keep the current tick's derived purity as a separate field (or
  decay toward the derived value) rather than short-circuiting on the stored
  one.
- Positive regression: a colony that starts in dearth and later sits in bloom
  harvests at the higher purity band.
