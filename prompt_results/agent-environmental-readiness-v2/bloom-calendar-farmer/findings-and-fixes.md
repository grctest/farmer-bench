# Findings and fixes — bloom-calendar farmer (current-source re-run)

Severity-ranked against current source at HEAD `b170effb`. Evidence: `source-verified` (direct read), `runtime-probed` (Node v26 TS-stripping), `committed-artifact` (lat.md/catalog/counterfactual lens). No live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | Mowing a blooming cash crop cannot stamp the nectar blackout | `source-verified` | `tools/registry/field-work.ts:1240-1302`; `engine/forage.ts:90-104,318-374` |
| F2 | MEDIUM | Cut-blackout window not published in apiary observation | `source-verified` | `engine/observe.ts:1005-1046`; `engine/observe-views.ts:2018-2114` |
| F4 | LOW | Bloom calendar uses flat 30-day months | `runtime-probed` + `source-verified` | `engine/bees.ts:570-571`; `engine/observe-views.ts:2087-2088` |

### F1 — MEDIUM — bloom-crop mow unreachable

The only writers of `lastForageCutDay` are `manage_field action=cut` (needs `pastureAcres > 0` and ≥100 kg harvested, `field-work.ts:1249-1258`) and `cutForageField` (needs `standCanBeCut`: bare/alfalfa/cover_mix/clover/vetch/cereal_rye or mature, `forage.ts:90-104`). Blooming canola/sunflower/pumpkin/potato (all `BLOOM_CROPS`, `apiary-quality.ts:728-735`) satisfy neither; `terminate`/`mulch` work orders do not stamp the field. The blackout consequence therefore cannot be triggered on the cash-crop bloom sources the persona must avoid mowing.
**Fix:** add `manage_field action=mow_bloom` writing `lastForageCutYearIndex`/`lastForageCutDay` for any standing `BLOOM_CROPS` field (with a consequence notice), or write the stamp on `terminate`/`mulch` completion.

### F2 — MEDIUM — cut blackout not observed

`ApiaryObservation` (`observe.ts:1005-1046`) and `projectApiaryBlocks` (`observe-views.ts:2018-2114`) publish `inBloom`, `forageIndex` and `bloomCalendar` but no cut stamp or expiry, so an agent sees low nectar without the causal signal.
**Fix:** publish `nectarWindow: { bloomActive, cutBlackoutUntilDay: lastForageCutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS, basis }`.

### F4 — LOW — 30-day month conversion

`apiaryBloomActive` and `projectApiaryBlocks` both compute `(month-1)*30 + day`. Runtime probe: goldenrod/aster "Oct 15" → day 285 vs true ordinal 288; `apiaryBloomActive(288) === false`. Internally consistent but date-inaccurate relative to the real-day season clock.
**Fix:** share a real-month-length `monthDayToOrdinal` helper from `core/calendar.ts` in both sites.

## Previously reported, now fixed (no longer reproducing)

- **Grade independent of bloom** — `honeyFloralPurityPct` now derives from `blooming`/`bloomActive` (92/88/80%) at `bees-winter-storage.ts:121-122`, reaching `apiaryStorageQuality`/`honeyGrade`. `source-verified`.
- **No counterfactual lens** — `cropLens('bloom-calendar-farmer', …, 'in-bloom-window','missed-bloom')` at `lifecycle-drivers-environmental.ts:1036`. `committed-artifact`.
- **Blackout cosmetic** — cut override reaches `nectarFlow` through `bloomBonusForField` → `bloomMultiplier` at `bees.ts:1064-1087,1112-1118`. `source-verified`.

## Working mechanics (no fix needed)

`APIARY_BLOOM_CALENDAR` loaded and live (`calibrated-livestock.ts:265`; `bees.ts:3,569`; `observe-views.ts:2086`); `bloomBonusForField` reaches daily gain (`bees.ts:1066-1085`); catalog nectar season/flow live (`apiary.json:14-16`; `bees.ts:858-883,1109-1118`); harvest capacity/grade/cash (`registry-apiary-harvest.ts:125-403`); schema args merged (`input-schema-fallbacks.ts`).
