# Findings and fixes — bloom-calendar farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read and `[runtime-probed]` by read-only probe; `[committed-artifact]` marks a declared reference lens. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Bloom-derived floral purity, the blackout consequence on nectar and the counterfactual are resolved. Three findings remain (2 medium, 1 low): a blooming cash crop cannot be mowed to stamp the blackout, the blackout window is not published, and the calendar uses flat 30-day months.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | Mowing a blooming cash crop cannot stamp the nectar blackout | `[source-verified]` | `tools/registry/field-work.ts:1240-1302`; `engine/forage.ts#standCanBeCut` |
| F2 | MEDIUM | Cut-blackout window not published in apiary observation | `[source-verified]` | `engine/observe.ts:1005-1046`; `engine/observe-views.ts` |
| F4 | LOW | Bloom calendar uses flat 30-day months | `[runtime-probed]` + `[source-verified]` | `engine/bees.ts:570-571`; `engine/observe-views.ts:2087-2088` |

### F1 — MEDIUM — Bloom-crop mow unreachable

The only writers of `lastForageCutDay` are `manage_field action=cut` (needs `pastureAcres > 0` and ≥100 kg harvested) and `cutForageField` (needs `standCanBeCut`: bare/alfalfa/cover_mix/clover/vetch/cereal_rye or mature). Blooming canola/sunflower/pumpkin/potato satisfy neither; `terminate`/`mulch` do not stamp the field, so the blackout consequence cannot be triggered on the cash-crop bloom sources the persona must avoid mowing.
**Fix:** add `manage_field action=mow_bloom` writing `lastForageCutYearIndex`/`lastForageCutDay` for any standing `BLOOM_CROPS` field with a consequence notice, or stamp on `terminate`/`mulch` completion.
**Regression scenarios:** positive — mowing a blooming canola field stamps the cut and suppresses nectar; negative — the blackout is unreachable on any cash-crop bloom.

### F2 — MEDIUM — Cut blackout not observed

`ApiaryObservation` and `projectApiaryBlocks` publish `inBloom`, `forageIndex` and `bloomCalendar` but no cut stamp or expiry, so an agent sees low nectar without the causal signal.
**Fix:** publish `nectarWindow: { bloomActive, cutBlackoutUntilDay: lastForageCutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS, basis }`.
**Regression scenarios:** positive — the agent sees the blackout expiry and can replan placement; negative — low nectar appears with no explanation.

### F4 — LOW — Flat 30-day months

`apiaryBloomActive` and `projectApiaryBlocks` compute `(month-1)*30 + day`. Probe: goldenrod/aster "Oct 15" maps to day 285 vs true ordinal 288, and `apiaryBloomActive(288) === false`. Internally consistent but date-inaccurate versus the real-day season clock.
**Fix:** share a real-month-length `monthDayToOrdinal` helper from `core/calendar.ts` in both sites.
**Regression scenarios:** positive — the bloom window lands on the true calendar day; negative — late-season bloom windows are several days early.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Grade independent of bloom | RESOLVED `[source-verified]` | `honeyFloralPurityPct` derives from `blooming`/`bloomActive` (`bees-winter-storage.ts`), reaching `apiaryStorageQuality`/`honeyGrade` |
| No counterfactual lens | RESOLVED `[committed-artifact]` | `cropLens('bloom-calendar-farmer', …, 'in-bloom-window','missed-bloom')` at `lifecycle-drivers-environmental.ts:1036` |
| Blackout cosmetic | RESOLVED `[source-verified]` | cut override reaches `nectarFlow` through `bloomBonusForField` → `bloomMultiplier` (`bees.ts`) |

## Evidence chain (no fix needed)

`APIARY_BLOOM_CALENDAR` loaded and live; `bloomBonusForField` reaches daily gain; catalog nectar season/flow live; harvest capacity/grade/cash live; schema args merged (`input-schema-fallbacks.ts`). No live provider or full suite was run.
