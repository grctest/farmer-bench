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
