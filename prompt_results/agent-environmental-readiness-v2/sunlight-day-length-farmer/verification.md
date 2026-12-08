# Verification — sunlight-day-length farmer

## Method

Static audit of the cited `lat.md` sections and source files (read + grep).
**No benchmark run was executed** in this environment; the inherited Critical
S-01 is mechanism-confirmed but not seed-confirmed. `/tmp/opencode/audit-brief.md`
was absent, so the prompt's §6 spec was the authority.

## Static checks performed

| Check | Result |
|---|---|
| `gddForDay` uses daily tMin/tMax with upper cutoff | Yes — `phenology.ts:457-461` |
| `stageForGdd` drives stage from GDD fraction | Yes — `phenology.ts:465-479` |
| `solarGddModifier` called in live GDD path | Yes — `phenology.ts:1095` via `effectiveGddForDay`, from `agronomy.ts:1178` |
| Live agronomy passes solar | Yes — `agronomy.ts:1334` (`{ seed, solarMj: weather.solarMj }`) |
| `photoperiodFactor` applied to non-long-day crops | **No** — gated at `agronomy.ts:1143-1177` (S-02) |
| `vernalizationProgress` gates stage | Yes — `stageForStandGdd` (`phenology.ts:603-611`) |
| Single vernalization constant | **No** — 600 in both `agronomy.ts:256` and `phenology.ts:134` (S-04) |
| Day-length latitude matches Ames anchor | **No** — 42 vs 42.03 (S-03) |
| `DailyWeather` carries solar and temperature | Yes — `weather.ts:60-66` |

## Not verified dynamically

- S-01: which crop/seed fails to mature. Probe: run seed 1 for 365 days, plant a
  high-`gddTarget` crop, log `stage` and `gddAccrued` at day 365.
- Magnitude of stage skipping (S-05). Probe: log stage per tick for a winter
  crop across the vernalization transition.

## Suggested operator commands

```bash
bun run dev -- --seed 1          # repo runner
# grep the run log for stage transitions and gddAccrued vs gddTarget
```

## Enhancement pass

Re-read the prompt (`prompts/environmental-prompts/10-sunlight-day-length-farmer.md`) and
`lat.md/crops.md`/`lat.md/weather.md`, then re-derived each finding from current source with
read/grep only. No run, no `bun test`, no lat CLI (runtime not re-probed: seed 42, current
ruleset, "standard diversified farm", 365 days).

Re-verified (source-verified):

- S-02: `quarterlyCropGdd` still passes vernalization/photoperiod only for `long_day`
  (`agronomy.ts:1143-1177`); `CropPhotoperiodResponseClass` has no `'short_day'` member
  (`agronomy.ts:267`).
- S-03: `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:259`) vs `AMES_ANCHOR.latitudeDeg = 42.03`
  (`calibrated-weather.ts:20`).
- S-04: `WINTER_WHEAT_CHILLING_HOURS = 600` (`agronomy.ts:256`) and
  `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` (`phenology.ts:134`); proxy fallback
  `agronomy.ts:1165-1166`.
- S-05: `stageForStandGdd` returns the ladder stage directly after the hold
  (`phenology.ts:588-613`).
- S-06: shift scaling at `phenology.ts:461` inside `gddForDay` (`:439-462`).
- S-07: one `STAGE_GDD_FRACTIONS` table (`phenology.ts:113-133`) used by `stageForGdd`
  (`:465-479`).
- S-08: ceiling clamp `phenology.ts:1085`; forecast at `CALIBRATED_DAILY_GDD = 12`
  (`phenology.ts:14`, `:23-39`).
- S-01 (solar leg): `solarGddModifier` live via `effectiveGddForDay` (`phenology.ts:1095`) from
  `quarterlyCropGdd` (`agronomy.ts:1178`), solar passed at `agronomy.ts:1334`.

Could not be verified:

- S-01 maturity leg: needs a seed-1 365-day run; retained as needs-runtime with the original
  evidence class.

New finding:

- NEW-01: zoned `createCropStand` never receives `upperTempC` (`crop-zones.ts:521-547`; only
  `baseTempC` is threaded at `crop-zone-commit.ts:245,317,366`), so `gddForDay` uses `Infinity`
  (`phenology.ts:443`) while the whole-field path passes `crop.gdd.upper_c`
  (`crop-completion.ts:1107-1108`).

Queries used: `floweringHeatYieldFactor`; `stageForStandGdd|stageForGdd|gddForDay`;
`photoperiodFactor|vernalizationProgress`; `DAYLIGHT_LATITUDE_DEG|WINTER_WHEAT_CHILLING_HOURS`;
`latitudeDeg` in `calibrated-weather.ts`; `vernalizationIncluded`; `upper_c` in the catalog;
`baseTempC|upperTempC` in `crop-zones.ts`.

Evidence-class summary: all enhancement claims are source-verified; S-01 remains the only
needs-runtime item.
