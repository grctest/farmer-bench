# 6. NAV — does quality reach scoring and a decision?

The lens requires that a quality change be visible in NAV, not only in `data`. This stage traces the path from per-cell quality to `computeNav` and checks what a fixed-seed season actually shows.

## What works

- `computeNav` (`scoring.ts:477`) values realism zone crops through `zoneCropValues` (`scoring.ts:719` → `realism/zone-nav.ts:19-58`), which folds `growingCropValueCents`/`perennialStandValueCents` over zone stands. So there is a live NAV path for zone stands.
- Zone stand quality does affect biological yield when harvest settles: `crop-zones.ts#biologicalYield` uses `stand.cumulativeQuality` (`:827`) and quality-based price factors (`:840`). That is a real, settlement-affecting channel — but it is fed by the agronomy zone lifecycle, not by `qDayRollup`.
- The 365-day probe shows NAV changes over time (`20,725,169 → 10,802,071` across 13 samples), so scoring is live and produces decision-relevant numbers.

## What is broken or missing

- **No edge from `qDayRollup` to NAV.** `grep` across `scoring.ts`, `realism/zone-nav.ts`, and `observe.ts` finds no `qDay`, `fieldQDay`, `qDayByZone`, or `cropQuality` reference. `zoneCropValues` consumes `zone.cropStand`, whose `cumulativeQuality` is updated by `agronomy.ts:1089` from the zone lifecycle, not by Night cell quality. Therefore a cell quality change cannot move NAV even if the rollup is fixed.
- **The quality change is unobservable in the agent's NAV view.** `get_nav_breakdown` reports asset totals, not spatial quality; `buildObservation` has no quality block (stage 1). The agent cannot attribute a NAV move to field quality.
- **The seed-1 contrast is absent**: the 365-day probe shows `zoneQuality: 1`, `fieldQDay: 1`, and NAV declining for ordinary finance drain. There is no seed-1 observation where quality ≠ 1, so no evidence exists that coherence keeps NAV honest.

## Probe evidence

`/tmp/opencode/probe-spatial-16/season-probe.ts` (seed 1):

```
NAV_SAMPLES [20725169,20123523,19138103,18152683,17167263,16181843,15196423,14211003,13223083,12237663,11252243,10888112,10802071]
ZONE_STAND [{"id":"Z-01","stage":"mature","quality":1}]
OBS_QDAY 0 of 13
LASTGRIDSTATS_NIGHT [{"fieldQDay":1,"byZone":{}}, ...]
```

Code trace (no probe value fabricated): `scoring.ts:719 zoneCropValues` → `zone-nav.ts:19-58` → `growingCropValueCents(zoneStand, acres)`; no `qDay*` symbol appears in any of `scoring.ts`, `zone-nav.ts`, or `observe.ts`.

## How to fix

1. Persist Night `fieldQDay`/`qDayByZone` into a state field (stage 5 fix) and have `computeNav`/`zoneCropValues` apply it as a quality multiplier to growing-crop value — e.g., pass a `qualityFactor` into `growingCropValueCents` or debit a bounded quality-adjustment line.
2. Add the same factor to `computeDetailedNav`/`get_nav_breakdown` so the agent can see the quality contribution in NAV, not just in `data`.
3. Add a fixed-seed contrast probe that forces a low-quality cell, runs through Night, and asserts both `fieldQDay < 1` and a NAV delta attributable to quality; keep it out of `standard` scoring by the existing data-presence guard.

See findings F1 and F2 in [findings-and-fixes.md](findings-and-fixes.md).

## Anchors

`lat.md/scoring.md#NAV and outcomes`, `lat.md/state-model.md#NAV views`, `lat.md/engine-support.md#Zones and spatial readers`, `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`, `src/farmbench/engine/crop-zones.ts#biologicalYield`.
